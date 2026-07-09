const jwt = require('jsonwebtoken');
const { Message, Interest, Listing, User } = require('../models');

/**
 * Initialize Socket.IO event handlers for real-time chat.
 */
function initChatSocket(io) {
  // Authentication middleware for Socket.IO
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User ${socket.userId} connected (socket: ${socket.id})`);

    // Join a conversation room
    socket.on('join_conversation', async (data) => {
      try {
        const { interestId } = data;

        // Verify interest exists and is accepted
        const interest = await Interest.findByPk(interestId, {
          include: [{ model: Listing, as: 'listing' }],
        });

        if (!interest) {
          return socket.emit('error', { message: 'Conversation not found.' });
        }

        if (interest.status !== 'accepted') {
          return socket.emit('error', { message: 'Chat not available until interest is accepted.' });
        }

        // Verify user is participant
        const isParticipant =
          socket.userId === interest.tenant_id ||
          socket.userId === interest.listing.owner_id;

        if (!isParticipant) {
          return socket.emit('error', { message: 'Not authorized for this conversation.' });
        }

        const room = `conversation_${interestId}`;
        socket.join(room);
        socket.currentRoom = room;
        socket.interestId = interestId;

        console.log(`📩 User ${socket.userId} joined room ${room}`);
        socket.emit('joined_conversation', { interestId, room });
      } catch (err) {
        console.error('Join conversation error:', err);
        socket.emit('error', { message: 'Failed to join conversation.' });
      }
    });

    // Send a message
    socket.on('send_message', async (data) => {
      try {
        const { interestId, content, receiverId } = data;

        if (!content || !content.trim()) {
          return socket.emit('error', { message: 'Message content is required.' });
        }

        // Verify interest and participation
        const interest = await Interest.findByPk(interestId, {
          include: [{ model: Listing, as: 'listing' }],
        });

        if (!interest || interest.status !== 'accepted') {
          return socket.emit('error', { message: 'Cannot send message. Chat not available.' });
        }

        const isParticipant =
          socket.userId === interest.tenant_id ||
          socket.userId === interest.listing.owner_id;

        if (!isParticipant) {
          return socket.emit('error', { message: 'Not authorized.' });
        }

        // Determine receiver
        const actualReceiverId = receiverId ||
          (socket.userId === interest.tenant_id
            ? interest.listing.owner_id
            : interest.tenant_id);

        // Persist message
        const message = await Message.create({
          interest_id: interestId,
          sender_id: socket.userId,
          receiver_id: actualReceiverId,
          content: content.trim(),
        });

        // Fetch sender info
        const sender = await User.findByPk(socket.userId, {
          attributes: ['id', 'name'],
        });

        const messageData = {
          id: message.id,
          interest_id: interestId,
          sender_id: socket.userId,
          receiver_id: actualReceiverId,
          content: message.content,
          created_at: message.created_at,
          sender: { id: sender.id, name: sender.name },
        };

        // Emit to the room (both participants receive it)
        const room = `conversation_${interestId}`;
        io.to(room).emit('receive_message', messageData);

      } catch (err) {
        console.error('Send message error:', err);
        socket.emit('error', { message: 'Failed to send message.' });
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      const { interestId } = data;
      const room = `conversation_${interestId}`;
      socket.to(room).emit('user_typing', { userId: socket.userId });
    });

    socket.on('stop_typing', (data) => {
      const { interestId } = data;
      const room = `conversation_${interestId}`;
      socket.to(room).emit('user_stop_typing', { userId: socket.userId });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 User ${socket.userId} disconnected`);
    });
  });
}

module.exports = { initChatSocket };
