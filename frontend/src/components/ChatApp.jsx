import React, { useState } from "react";
import ChatList from "./ChatList.jsx";
import ChatRoom from "./ChatRoom.jsx";
import useSocket from "../hooks/useSocket";

const ChatApp = () => {
  const [userId, setUserId] = useState(""); // type manually for now
  const [roomId, setRoomId] = useState(null);

  const socket = useSocket(userId);

  return (
    <div style={{ display: "flex", gap: "20px", padding: "20px" }}>
      {!userId ? (
        <div>
          <h3>Enter User ID to Join Chat</h3>
          <input value={userId} onChange={(e) => setUserId(e.target.value)} />
        </div>
      ) : (
        <>
          <ChatList userId={userId} onSelectRoom={setRoomId} />
          {roomId && <ChatRoom socket={socket} userId={userId} roomId={roomId} />}
        </>
      )}
    </div>
  );
};

export default ChatApp;
