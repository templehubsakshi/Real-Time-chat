import React, { useEffect, useState, useRef } from "react";
import axios from "axios";

const ChatRoom = ({ socket, userId, roomId }) => {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [roomInfo, setRoomInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!roomId || !socket) return;

    console.log(`🔄 Setting up room ${roomId} for user ${userId}`);
    setIsLoading(true);

    // Join the room via socket
    socket.emit("room:join", roomId);

    // Listener for room history
    const handleRoomHistory = (data) => {
      console.log('📦 Room history received:', data);
      setRoomInfo(data.room);
      setMessages(data.messages || []);
      setIsLoading(false);
      
      // Mark messages as read
      socket.emit('messages:mark_read', { roomId, userId });
    };

    // Listener for new incoming messages
    const handleMessageReceive = (msg) => {
      console.log('📨 New message received:', msg);
      
      // Add message to state (this will work for BOTH sender and receiver)
      setMessages((prev) => {
        // Check if message already exists (prevent duplicates)
        const exists = prev.some(m => m._id?.toString() === msg._id?.toString());
        if (exists) {
          console.log('⚠️ Duplicate message detected, skipping');
          return prev;
        }
        return [...prev, msg];
      });
      
      // Mark as read if not sent by current user
      if (msg.sender._id !== userId) {
        socket.emit('messages:mark_read', { roomId, userId });
      }
    };

    // Listener for errors
    const handleError = (error) => {
      console.error('❌ Socket error:', error);
      alert(error.message);
    };

    // Register listeners
    socket.on("room:history", handleRoomHistory);
    socket.on("message:receive", handleMessageReceive);
    socket.on("error", handleError);

    // CLEANUP
    return () => {
      console.log('🧹 Cleaning up room listeners');
      socket.emit("room:leave", roomId);
      socket.off("room:history", handleRoomHistory);
      socket.off("message:receive", handleMessageReceive);
      socket.off("error", handleError);
    };
  }, [roomId, socket, userId]);

  const sendMessage = () => {
    if (!text.trim() || !socket) {
      console.warn('⚠️ Cannot send empty message');
      return;
    }

    console.log('📤 Sending message:', text);

    // Send message to server
    socket.emit("message:send", { 
      roomId, 
      senderId: userId, 
      text: text.trim() 
    });

    // Clear input immediately
    setText("");
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (isLoading) {
    return <div style={{ padding: "20px" }}>Loading chat...</div>;
  }

  return (
    <div className="chat-room" style={{ 
      border: "1px solid #ccc", 
      padding: "20px", 
      borderRadius: "8px",
      width: "500px"
    }}>
      <h3 style={{ marginTop: 0 }}>
        💬 Chat: {roomInfo?.postId?.title || "Unknown Item"}
      </h3>
      
      <div 
        className="messages" 
        style={{ 
          height: "400px", 
          overflowY: "auto", 
          border: "1px solid #ddd", 
          padding: "15px",
          marginBottom: "15px",
          backgroundColor: "#f9f9f9",
          borderRadius: "4px"
        }}
      >
        {messages.length === 0 ? (
          <p style={{ textAlign: "center", color: "#999" }}>No messages yet. Start the conversation!</p>
        ) : (
          messages.map((msg, i) => {
            const isMe = msg.sender._id === userId || msg.sender === userId;
            
            return (
              <div 
                key={msg._id || i} 
                style={{ 
                  textAlign: isMe ? "right" : "left",
                  marginBottom: "12px"
                }}
              >
                <div style={{
                  display: "inline-block",
                  maxWidth: "70%",
                  padding: "10px 15px",
                  borderRadius: "12px",
                  backgroundColor: isMe ? "#007bff" : "#e9ecef",
                  color: isMe ? "white" : "black",
                  textAlign: "left",
                  wordWrap: "break-word"
                }}>
                  {!isMe && (
                    <div style={{ fontWeight: "bold", fontSize: "12px", marginBottom: "4px" }}>
                      {msg.sender.name || "Unknown"}
                    </div>
                  )}
                  <div>{msg.text}</div>
                  <div style={{ 
                    fontSize: "10px", 
                    marginTop: "4px", 
                    opacity: 0.7 
                  }}>
                    {new Date(msg.timestamp).toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="send-box" style={{ display: "flex", gap: "10px" }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your message..."
          style={{ 
            flex: 1, 
            padding: "10px",
            borderRadius: "4px",
            border: "1px solid #ccc"
          }}
        />
        <button 
          onClick={sendMessage}
          disabled={!text.trim()}
          style={{
            padding: "10px 20px",
            backgroundColor: text.trim() ? "#007bff" : "#ccc",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: text.trim() ? "pointer" : "not-allowed"
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatRoom;