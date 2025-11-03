// src/pages/Home.js
import React, { useState } from "react";
import ClaimForm from "../components/ChatApp.jsx";
import ClaimNotifications from "../components/ClaimNotifications.jsx";
import ChatRoom from "../components/ChatRoom.jsx";
import ChatList from "../components/ChatList.jsx";

function Home({ currentUser }) {
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [activeChatRoom, setActiveChatRoom] = useState(null);
  const posts = []; 

  const handleClaimClick = (post) => {
    setSelectedPost(post);
    setShowClaimForm(true);
  };

  return (
    <div className="home-container">
      <ClaimNotifications
        userId={currentUser._id}
        onClaimAccepted={(roomId) => setActiveChatRoom(roomId)}
      />

      <div className="posts-feed">
        {posts.map((post) => (
          <div key={post._id} className="post-card">
            {/* Post content */}
            {post.userId !== currentUser._id && post.status === "lost" && (
              <button onClick={() => handleClaimClick(post)}>Claim Item</button>
            )}
          </div>
        ))}
      </div>

      <ChatList
        userId={currentUser._id}
        onSelectRoom={(roomId) => setActiveChatRoom(roomId)}
      />

      {showClaimForm && (
        <ClaimForm
          post={selectedPost}
          currentUserId={currentUser._id}
          onClose={() => setShowClaimForm(false)}
          onSuccess={() => alert("Claim submitted!")}
        />
      )}

      {activeChatRoom && (
        <ChatRoom
          roomId={activeChatRoom}
          currentUserId={currentUser._id}
          onClose={() => setActiveChatRoom(null)}
        />
      )}
    </div>
  );
}

export default Home;
