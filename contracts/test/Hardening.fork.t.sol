// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {RecordRaceForkTest} from "./RecordRace.fork.t.sol";
import {BountyBoard} from "../src/BountyBoard.sol";
import {RecordRace} from "../src/RecordRace.sol";
import {Netlist} from "./utils/Netlist.sol";

/// What a compromised, upgradeable factory could register: a "processor" that says whatever its owner wants.
contract FakeCpu {
    address immutable o = msg.sender;
    function ownerOf(uint256) external view returns (address) { return o; }
    function netlist(uint256) external pure returns (bytes memory) { return hex"00000002000003"; }
    function circuitInfo(uint256) external pure returns (uint32, uint32, uint32, uint32) { return (2, 1, 0, 1); }
    function eval(uint256, bytes calldata x) external pure returns (bytes memory) {
        uint8 v = uint8(x[0]);
        return abi.encodePacked(uint8((v & 1) ^ (v >> 1)));
    }
}

contract FeeToken {
    mapping(address => uint256) public balanceOf;
    function mint(address a, uint256 v) external { balanceOf[a] += v; }
    function transferFrom(address f, address t, uint256 v) external returns (bool) { balanceOf[f] -= v; balanceOf[t] += v - v / 100; return true; }
    function transfer(address t, uint256 v) external returns (bool) { balanceOf[msg.sender] -= v; balanceOf[t] += v; return true; }
}

contract HostilePayee {
    receive() external payable { assembly { revert(0, 1000000) } }
}

contract HardeningForkTest is RecordRaceForkTest {
    function test_hard_fakeProcessorRejected() public {
        uint256 id = _new(20, 4);
        vm.prank(bob);
        FakeCpu fake = new FakeCpu();
        vm.mockCall(address(FACTORY), abi.encodeWithSignature("isCPU(address)", address(fake)), abi.encode(true));
        uint256 e = _commitR(id, bob, hex"00000002000003");
        skip(10 minutes);
        vm.prank(bob);
        (bool ok,) = address(race).call(abi.encodeCall(race.reveal, (id, e, address(fake), 1, bytes32("s"))));
        assertFalse(ok, "fake processor accepted");
    }

    function test_hard_feeOnTransferRejected() public {
        FeeToken t = new FeeToken();
        t.mint(requester, 100e6);
        race = _deployRace();
        race.setTokenAllowed(address(t), true);
        vm.prank(requester);
        (bool ok,) = address(race).call(abi.encodeCall(race.createRace, (_params(address(t), 50e6, 20, 4), _xorTable())));
        assertFalse(ok, "under-collateralized escrow accepted");
    }

    function test_hard_tokenMustBeContract() public {
        (bool ok,) = address(board).call(abi.encodeCall(board.setTokenAllowed, (address(0xbeef), true)));
        assertFalse(ok);
    }

    function test_hard_adminCannotBrickFees() public {
        (bool a,) = address(board).call(abi.encodeCall(board.setTreasury, (address(0))));
        assertFalse(a, "zero treasury");
        board.transferOwnership(alice);
        assertEq(board.owner(), address(this), "ownership must be accepted");
        vm.prank(bob);
        (bool b,) = address(board).call(abi.encodeWithSignature("acceptOwnership()"));
        assertFalse(b);
        vm.prank(alice);
        (bool c,) = address(board).call(abi.encodeWithSignature("acceptOwnership()"));
        assertTrue(c);
        assertEq(board.owner(), alice);
    }

    function _wonBounty(address winner) internal returns (uint256 id) {
        id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        bytes memory nl = Netlist.xor2();
        uint256 s = _commit(id, winner, nl, "a");
        uint256 cid = _tapeout(alice, nl, 2, 1);
        if (winner != alice) {
            vm.prank(alice);
            (bool ok,) = address(circ).call(abi.encodeWithSignature("transferFrom(address,address,uint256)", alice, winner, cid));
            assertTrue(ok);
        }
        vm.prank(winner);
        board.reveal(id, s, address(circ), cid, "a");
        board.verifyChunk(id, s, 4);
        skip(3 hours);
    }

    function test_hard_hostilePayeeCannotBlockSettlement() public {
        HostilePayee h = new HostilePayee();
        uint256 id = _wonBounty(address(h));
        board.finalize(id);
        assertTrue(board.getBounty(id).settled);
        assertEq(board.claimable(address(h), address(0)), 0.95 ether);
    }

    function test_hard_lowGasCannotDivertPayout() public {
        uint256 id = _wonBounty(alice);
        for (uint256 g = 60_000; g < 320_000; g += 4_000) {
            uint256 snap = vm.snapshotState();
            (bool ok,) = address(board).call{gas: g}(abi.encodeCall(board.finalize, (id)));
            if (ok) assertEq(board.claimable(alice, address(0)), 0, "payout diverted to manual claim");
            vm.revertToState(snap);
        }
    }

    function test_hard_unboundedInputsRejected() public {
        race = _deployRace();
        RecordRace.Params memory p = _params(address(0), 1 ether, 20, 4);
        p.metadataURI = string(new bytes(20_000));
        vm.prank(requester);
        (bool a,) = address(race).call{value: 1 ether}(abi.encodeCall(race.createRace, (p, _xorTable())));
        assertFalse(a, "huge metadata");
        BountyBoard.BountyParams memory q = BountyBoard.BountyParams(address(0), 1 ether, 2, 1, BountyBoard.Win.FIRST_VALID, 0, 1 hours, type(uint64).max, "");
        vm.prank(requester);
        (bool b,) = address(board).call{value: 1 ether + POSTING_FEE}(abi.encodeCall(board.createBounty, (q, _xorTable())));
        assertFalse(b, "escrow locked forever");
    }

    function test_hard_pagedReads() public {
        uint256 id = _new(20, 4);
        for (uint256 i; i < 5; i++) _commitR(id, alice, abi.encodePacked(i));
        (bool ok, bytes memory r) = address(race).staticcall(abi.encodeWithSignature("getEntriesPage(uint256,uint256,uint256)", id, 3, 10));
        assertTrue(ok, "needs paging");
        assertEq(abi.decode(r, (RecordRace.Entry[])).length, 2);
    }
}
