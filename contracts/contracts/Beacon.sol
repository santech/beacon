// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Beacon — Broadcast on-chain status signals
contract Beacon {
    struct Signal {
        address sender;
        string status;
        string message;
        uint8 urgency; // 1=info 2=attention 3=urgent 4=critical
        uint256 timestamp;
    }

    Signal[] public signals;
    mapping(address => uint256) public lastSignalId;
    mapping(address => bool) public hasSignal;
    address[] public beacons;
    uint256 public totalSignals;

    event SignalSent(uint256 indexed id, address sender, uint8 urgency, string status);

    function broadcast(string calldata status, string calldata message, uint8 urgency) external {
        require(urgency >= 1 && urgency <= 4, "Urgency 1-4");
        require(bytes(status).length > 0, "Empty status");
        uint256 id = signals.length;
        signals.push(Signal(msg.sender, status, message, urgency, block.timestamp));
        if (!hasSignal[msg.sender]) {
            beacons.push(msg.sender);
            hasSignal[msg.sender] = true;
        }
        lastSignalId[msg.sender] = id;
        totalSignals++;
        emit SignalSent(id, msg.sender, urgency, status);
    }

    function getLatest(address who) external view returns (
        string memory status, string memory message, uint8 urgency, uint256 timestamp
    ) {
        require(hasSignal[who], "No signals");
        Signal storage s = signals[lastSignalId[who]];
        return (s.status, s.message, s.urgency, s.timestamp);
    }

    function getRecent(uint256 count) external view returns (
        address[] memory senders, string[] memory statuses, string[] memory messages,
        uint8[] memory urgencies, uint256[] memory timestamps
    ) {
        uint256 len = signals.length;
        uint256 n = count > len ? len : count;
        senders = new address[](n);
        statuses = new string[](n);
        messages = new string[](n);
        urgencies = new uint8[](n);
        timestamps = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            Signal storage s = signals[len - 1 - i];
            senders[i] = s.sender;
            statuses[i] = s.status;
            messages[i] = s.message;
            urgencies[i] = s.urgency;
            timestamps[i] = s.timestamp;
        }
    }

    function getActiveBeacons(uint256 count) external view returns (address[] memory) {
        uint256 len = beacons.length;
        uint256 n = count > len ? len : count;
        address[] memory result = new address[](n);
        for (uint256 i = 0; i < n; i++) result[i] = beacons[len - 1 - i];
        return result;
    }
}
