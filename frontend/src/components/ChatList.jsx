import React, { useEffect, useState } from "react";
import axios from "axios";

const ChatList = ({ userId, onSelectRoom }) => {
  const [rooms, setRooms] = useState([]);

  useEffect(() => {
    if (!userId) return;

    const fetchRooms = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/chat/rooms/${userId}`);
        setRooms(res.data.rooms || []);
      } catch (err) {
        console.error("Error fetching rooms:", err);
      }
    };

    fetchRooms();
  }, [userId]);

  return (
    <div style={{ border: "1px solid #ccc", padding: "20px", width: "300px", borderRadius: "8px" }}>
      <h3>💬 Chat Rooms</h3>
      {rooms.length === 0 ? (
        <p>No active chats</p>
      ) : (
        rooms.map((room) => (
          <div 
            key={room._id} 
            onClick={() => onSelectRoom(room._id)}
            style={{
              padding: "10px",
              marginBottom: "10px",
              border: "1px solid #ddd",
              borderRadius: "4px",
              cursor: "pointer",
              backgroundColor: "#f9f9f9"
            }}
          >
            <strong>{room.postId?.title || "Unknown Item"}</strong>
            <br />
            <small>
              {room.postOwner._id === userId ? room.claimer.name : room.postOwner.name}
            </small>
            {room.unreadCount > 0 && (
              <span style={{
                backgroundColor: "red",
                color: "white",
                borderRadius: "50%",
                padding: "2px 8px",
                fontSize: "12px",
                marginLeft: "10px"
              }}>
                {room.unreadCount}
              </span>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default ChatList;