// import React, { useState } from "react";
// import ChatList from "./components/ChatList.jsx";
// import ChatRoom from "./components/ChatRoom.jsx";

// import useSocket from "./hooks/useSocket";


// const ChatApp = () => {
//   const [userId, setUserId] = useState(""); // type manually for now
//   const [roomId, setRoomId] = useState(null);

//   const socket = useSocket(userId);

//   return (
//     <div style={{ display: "flex", gap: "20px", padding: "20px" }}>
//       {!userId ? (
//         <div>
//           <h3>Enter User ID to Join Chat</h3>
//           <input value={userId} onChange={(e) => setUserId(e.target.value)} />
//         </div>
//       ) : (
//         <>
//           <ChatList userId={userId} onSelectRoom={setRoomId} />
//           {roomId && <ChatRoom socket={socket} userId={userId} roomId={roomId} />}
//         </>
//       )}
//     </div>
//   );
// };

// export default ChatApp;
// src/App.jsx
import React, { useState } from "react";
import ChatRoom from "./components/ChatRoom";
import ChatList from "./components/ChatList";
import useSocket from "./hooks/useSocket";

const App = () => {
  const users = {
    alice: "673f7b123456789abcdef001",
    bob: "673f7b123456789abcdef002"
  };

  const testRoomId = "673f7b123456789abcdef004";
  const [currentUser, setCurrentUser] = useState(users.alice);
  const socket = useSocket(currentUser);

  return (
    <div style={{ padding: "20px" }}>
      <h1>💬 Chat Test</h1>
      
      <div style={{ marginBottom: "20px" }}>
        <button onClick={() => setCurrentUser(users.alice)}>
          Login as Alice
        </button>
        <button onClick={() => setCurrentUser(users.bob)}>
          Login as Bob
        </button>
      </div>

      <p>Current: {currentUser === users.alice ? "Alice" : "Bob"}</p>

      <div style={{ display: "flex", gap: "20px" }}>
        <ChatList userId={currentUser} onSelectRoom={() => {}} />
        {socket && (
          <ChatRoom 
            socket={socket} 
            userId={currentUser} 
            roomId={testRoomId} 
          />
        )}
      </div>
    </div>
  );
};

export default App;