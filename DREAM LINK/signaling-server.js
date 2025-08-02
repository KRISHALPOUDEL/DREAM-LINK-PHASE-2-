const http = require('http');
const socketIo = require('socket.io');

const server = http.createServer();
const io = socketIo(server, { cors: { origin: '*' } });

const users = {};
const groupRooms = {};

io.on('connection', (socket) => {
  // User joins with their userId
  socket.on('join', (userId) => {
    users[userId] = socket.id;
    socket.userId = userId;
  });

  // Join group call room
  socket.on('join-room', ({ roomId, userId }) => {
    socket.join(roomId);
    if (!groupRooms[roomId]) groupRooms[roomId] = [];
    if (!groupRooms[roomId].includes(userId)) groupRooms[roomId].push(userId);
    io.to(roomId).emit('room-users', groupRooms[roomId]);
  });
  // Leave group call room
  socket.on('leave-room', ({ roomId, userId }) => {
    socket.leave(roomId);
    if (groupRooms[roomId]) groupRooms[roomId] = groupRooms[roomId].filter(id => id !== userId);
    io.to(roomId).emit('room-users', groupRooms[roomId]);
  });

  // Group call signaling
  socket.on('group-call-offer', ({ roomId, from, offer }) => {
    socket.to(roomId).emit('group-call-offer', { from, offer });
  });
  socket.on('group-call-answer', ({ roomId, from, answer }) => {
    socket.to(roomId).emit('group-call-answer', { from, answer });
  });
  socket.on('group-ice-candidate', ({ roomId, from, candidate }) => {
    socket.to(roomId).emit('group-ice-candidate', { from, candidate });
  });

  // Call offer
  socket.on('call-offer', ({ to, offer, from }) => {
    if (users[to]) io.to(users[to]).emit('call-offer', { from, offer });
  });

  // Call answer
  socket.on('call-answer', ({ to, answer, from }) => {
    if (users[to]) io.to(users[to]).emit('call-answer', { from, answer });
  });

  // ICE candidate
  socket.on('ice-candidate', ({ to, candidate, from }) => {
    if (users[to]) io.to(users[to]).emit('ice-candidate', { from, candidate });
  });

  // End call
  socket.on('end-call', ({ to, from }) => {
    if (users[to]) io.to(users[to]).emit('end-call', { from });
  });

  socket.on('disconnect', () => {
    if (socket.userId) delete users[socket.userId];
    // Remove from all group rooms
    Object.keys(groupRooms).forEach(roomId => {
      groupRooms[roomId] = groupRooms[roomId].filter(id => id !== socket.userId);
      io.to(roomId).emit('room-users', groupRooms[roomId]);
    });
  });
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`Signaling server running on http://localhost:${PORT}`);
}); 