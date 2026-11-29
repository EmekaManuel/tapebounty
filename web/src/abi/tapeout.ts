import { parseAbi } from 'viem'

export const circuitsAbi = parseAbi([
  'function tapeout(bytes nl, uint32 nIn, uint32 nOut) payable returns (uint256 id)',
  'function eval(uint256 id, bytes inputs) view returns (bytes)',
  'function circuitInfo(uint256 id) view returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount)',
  'function netlist(uint256 id) view returns (bytes)',
  'function ownerOf(uint256 id) view returns (address)',
  'function nextId() view returns (uint256)',
  'function transistors() view returns (address)',
  'function TAPEOUT_FEE() view returns (uint256)',
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)',
])

export const transistorsAbi = parseAbi([
  'function mint(uint256 id, uint256 amount)',
  'function mintPrice() view returns (uint256)',
  'function protocolFee() view returns (uint256)',
  'function balanceOf(address account, uint256 id) view returns (uint256)',
])

export const erc20Abi = parseAbi([
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
])
