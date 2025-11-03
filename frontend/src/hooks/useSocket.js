import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const useSocket = (userId) => {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!userId) return;

    const s = io("http://localhost:5000", {
      transports: ["websocket"],
    });

    s.on("connect", () => {
      console.log("✅ Connected to socket:", s.id);
      s.emit("user:join", userId);
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [userId]);

  return socket;
};

export default useSocket;
