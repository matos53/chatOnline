// backend/index.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Conexão com o MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => console.log('Conectado ao MongoDB Atlas'))
  .catch(err => console.error('Erro de conexão ao MongoDB:', err));

io.on('connection', (socket) => {
  console.log(`Usuário conectado: ${socket.id}`);

  // Evento para entrar em uma sala
  socket.on('join_room', async (room) => {
    socket.join(room);
    console.log(`Usuário ${socket.id} entrou na sala: ${room}`);

    // Carregar o histórico de mensagens da sala
    try {
      const messages = await Message.find({ room }).sort({ timestamp: 1 }).limit(50);
      socket.emit('load_history', messages);
    } catch (err) {
      console.error('Erro ao carregar histórico:', err);
    }
  });

  // Evento para receber mensagens do cliente
  socket.on('send_message', async (data) => {
    const { room, username, message } = data;
    
    const newMessage = new Message({ room, username, message });
    await newMessage.save();

    // Envia a mensagem para todos os clientes na mesma sala
    io.to(room).emit('receive_message', newMessage);
  });

  // Evento para o indicador de digitação
  socket.on('typing', (data) => {
    socket.to(data.room).emit('typing', data);
  });

  socket.on('disconnect', () => {
    console.log(`Usuário desconectado: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));