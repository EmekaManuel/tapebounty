/**
 * End-to-end flow against the local anvil fork (./scripts/dev-fork.sh), using the frontend's own libs.
 * Run: E2E=1 npx vitest run src/e2e.fork.test.ts
 */
import { describe, expect, it } from 'vitest'
import { createWalletClient, encodeAbiParameters, http, keccak256, parseEther, parseEventLogs, toHex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { bountyBoardAbi } from './abi/BountyBoard'
import { circuitsAbi, erc20Abi, transistorsAbi } from './abi/tapeout'
import { chain, config } from './config'
import { encodeMeta, fetchBounty, fetchSubmissions, fetchTable, rowsPerChunk, SubStatus } from './lib/board'
import { compileExpressions, encode, stats } from './lib/netlist'
import { firstMismatch, tableFromFunction, tableHex } from './lib/table'
import { send } from './lib/tx'
import { publicClient } from './lib/wallet'
import { hexToBytes } from 'viem'

// Anvil default test keys (public).
const REQUESTER = privateKeyToAccount('0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d')
const SOLVER = privateKeyToAccount('0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a')
const wallet = (account: typeof REQUESTER) => createWalletClient({ chain, account, transport: http() })

describe.runIf(process.env.E2E)('e2e on local fork', () => {
  it('full bounty lifecycle: post → commit → tape out → reveal → verify → finalize', async () => {
    const req = wallet(REQUESTER)
    const sol = wallet(SOLVER)
    const nIn = 6,
      nOut = 2
    const fnSrc = `const vol = x & 15, holder = bits[4], ref = bits[5];
if (vol >= 12 && holder) return 3; if (vol >= 8 || (holder && ref)) return 2; if (vol >= 4) return 1; return 0;`
    const table = tableFromFunction(fnSrc, nIn, nOut)
    // ---- post
    const reward = parseEther('0.02')
    const postingFee = await publicClient.readContract({ address: config.board, abi: bountyBoardAbi, functionName: 'postingFee' })
    const block = await publicClient.getBlock()
    const r1 = await send(req, {
      address: config.board,
      abi: bountyBoardAbi,
      functionName: 'createBounty',
      args: [
        {
          token: '0x0000000000000000000000000000000000000000',
          reward,
          nIn,
          nOut,
          win: 0,
          maxGates: 0,
          revealWindow: 3600,
          deadline: block.timestamp + 86400n,
          metadataURI: encodeMeta({ title: 'E2E fee tier', description: 'test', spec: { kind: 'js', source: fnSrc } }),
        },
        tableHex(table),
      ],
      value: reward + postingFee,
    })
    const id = Number(parseEventLogs({ abi: bountyBoardAbi, eventName: 'BountyCreated', logs: r1.logs })[0].args.bountyId)
    const b = await fetchBounty(id)
    expect(b.meta.title).toBe('E2E fee tier')
    expect(hexToBytes(await fetchTable(id))).toEqual(table)
    // ---- solve with the expression compiler
    // vol >= 12 : i3 & i2 ; vol >= 8 : i3 ; vol >= 4 : i3 | i2
    const src = `ge12 = i3 & i2
ge8 = i3
ge4 = i3 | i2
t3 = ge12 & i4
t2 = ~t3 & (ge8 | (i4 & i5))
t1 = ~t3 & ~t2 & ge4
out0 = t3 | t1
out1 = t3 | t2`
    const els = compileExpressions(src, nIn, nOut)
    expect(firstMismatch(els, table, nIn, nOut)).toBe(-1)
    const netlist = encode(els)
    const gates = BigInt(stats(els).nand)
    // ---- commit
    const salt = toHex(crypto.getRandomValues(new Uint8Array(32)))
    const hash = keccak256(
      encodeAbiParameters(
        [{ type: 'uint256' }, { type: 'address' }, { type: 'bytes32' }, { type: 'bytes32' }],
        [BigInt(id), SOLVER.address, keccak256(netlist), salt],
      ),
    )
    const onchainHash = await publicClient.readContract({
      address: config.board,
      abi: bountyBoardAbi,
      functionName: 'commitHashOf',
      args: [BigInt(id), SOLVER.address, netlist, salt],
    })
    expect(hash).toBe(onchainHash)
    const r2 = await send(sol, { address: config.board, abi: bountyBoardAbi, functionName: 'commit', args: [BigInt(id), hash] })
    const subIndex = Number(parseEventLogs({ abi: bountyBoardAbi, eventName: 'Committed', logs: r2.logs })[0].args.subIndex)
    // ---- mint NAND with BEM and tape out on the TapeBounty CPU
    const transistors = await publicClient.readContract({ address: config.cpu, abi: circuitsAbi, functionName: 'transistors' })
    const [price, fee] = await Promise.all([
      publicClient.readContract({ address: transistors, abi: transistorsAbi, functionName: 'mintPrice' }),
      publicClient.readContract({ address: transistors, abi: transistorsAbi, functionName: 'protocolFee' }),
    ])
    await send(sol, { address: config.bem, abi: erc20Abi, functionName: 'approve', args: [transistors, gates * price + fee] })
    await send(sol, { address: transistors, abi: transistorsAbi, functionName: 'mint', args: [0n, gates] })
    const tapeFee = await publicClient.readContract({ address: config.cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' })
    const r3 = await send(sol, { address: config.cpu, abi: circuitsAbi, functionName: 'tapeout', args: [netlist, nIn, nOut], value: tapeFee })
    const mint = parseEventLogs({ abi: circuitsAbi, eventName: 'Transfer', logs: r3.logs }).find((l) => BigInt(l.args.from) === 0n)!
    const circuitId = mint.args.tokenId
    // ---- reveal
    await send(sol, {
      address: config.board,
      abi: bountyBoardAbi,
      functionName: 'reveal',
      args: [BigInt(id), BigInt(subIndex), config.cpu, circuitId, salt],
    })
    let [s] = await fetchSubmissions(id)
    expect(s.status).toBe(SubStatus.REVEALED)
    expect(BigInt(s.gateCount)).toBe(gates)
    // ---- verify in chunks
    const chunk = rowsPerChunk(s.gateCount, 1 << nIn)
    while (s.status === SubStatus.REVEALED) {
      await send(sol, {
        address: config.board,
        abi: bountyBoardAbi,
        functionName: 'verifyChunk',
        args: [BigInt(id), BigInt(subIndex), chunk],
        gas: config.verifyGasTarget + 5_000_000n,
      })
      ;[s] = await fetchSubmissions(id)
    }
    expect(s.status).toBe(SubStatus.VALID)
    // ---- time travel past settlement and finalize
    await publicClient.request({ method: 'evm_increaseTime' as never, params: [7201] as never })
    await publicClient.request({ method: 'evm_mine' as never, params: [] as never })
    const before = await publicClient.getBalance({ address: SOLVER.address })
    const r4 = await send(req, { address: config.board, abi: bountyBoardAbi, functionName: 'finalize', args: [BigInt(id)] })
    const ev = parseEventLogs({ abi: bountyBoardAbi, eventName: 'Finalized', logs: r4.logs })[0]
    expect(ev.args.payout).toBe((reward * 95n) / 100n)
    const after = await publicClient.getBalance({ address: SOLVER.address })
    expect(after - before).toBe((reward * 95n) / 100n)
    console.log(`e2e ok: bounty ${id}, circuit #${circuitId}, ${gates} gates, ${chunk} rows/chunk`)
  }, 120_000)
})
