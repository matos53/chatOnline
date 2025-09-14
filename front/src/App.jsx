import { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import './App.css';

const socket = io.connect("http://localhost:3001");
const audio = new Audio("/notification.mp3");

function App() {
  const [message, setMessage] = useState("");
  const [messagesList, setMessagesList] = useState([]);
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [typingMessage, setTypingMessage] = useState("");

  const messageListRef = useRef(null);

  useEffect(() => {
    socket.on("receive_message", (data) => {
      setMessagesList((list) => [...list, data]);
      setTypingMessage("");
      if (data.username !== username) {
        audio.play();
      }
    });
    
    socket.on("load_history", (messages) => {
      setMessagesList(messages);
    });

    socket.on("typing", (data) => {
      setTypingMessage(`${data.username} está digitando...`);
    });

    return () => {
      socket.off("receive_message");
      socket.off("load_history");
      socket.off("typing");
    };
  }, []);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messagesList]);

  const joinRoom = () => {
    if (username.trim() !== "" && room.trim() !== "") {
      socket.emit("join_room", room);
      setShowChat(true);
    }
  };

  const leaveRoom = () => {
    setShowChat(false);
    setMessagesList([]);
    setRoom("");
    setMessage("");
  };

  const sendMessage = () => {
    if (message.trim() !== "") {
      socket.emit("send_message", { room, username, message });
      setMessage("");
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter') {
      sendMessage();
    } else {
      socket.emit("typing", { room, username });
    }
  };

  return (
    <div className="App">
      {!showChat ? (
        <div className="join-container">
          <h1>PapoDev</h1>
          <input 
            type="text" 
            placeholder="Seu nome..." 
            value={username}
            onChange={(e) => setUsername(e.target.value)} 
          />
          <input 
            type="text" 
            placeholder="Nome da sala..." 
            value={room}
            onChange={(e) => setRoom(e.target.value)} 
          />
          <button onClick={joinRoom}>Entrar na Sala</button>
        </div>
      ) : (
        <div className="chat-container">
          <h2>
            <button onClick={leaveRoom}>&lt;</button>
            Sala: {room}
          </h2>
          <div className="message-list" ref={messageListRef}>
            {messagesList.map((msg, index) => (
              <div 
                key={index} 
                className={`message-container ${msg.username === username ? "sent" : "received"}`}
              >
                <div className="username">{msg.username}</div>
                <p>{msg.message}</p>
              </div>
            ))}
          </div>
          <div className="typing-message">
            {typingMessage}
          </div>
          <div className="message-input-container">
            <input 
              type="text" 
              placeholder="Digite sua mensagem..." 
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <button onClick={sendMessage}>Enviar</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;