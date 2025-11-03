// import mongoose from 'mongoose';

// const MessageSchema = new mongoose.Schema({
//   sender: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   text: {
//     type: String,
//     required: true
//   },
//   timestamp: {
//     type: Date,
//     default: Date.now
//   },
//   read: {
//     type: Boolean,
//     default: false
//   }
// });

// const ChatRoomSchema = new mongoose.Schema({
//   postId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Post',
//     required: true
//   },
//   postOwner: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   claimer: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   status: {
//     type: String,
//     enum: ['pending', 'active', 'closed'],
//     default: 'pending'
//   },
//   messages: [MessageSchema],
//   createdAt: {
//     type: Date,
//     default: Date.now
//   },
//   updatedAt: {
//     type: Date,
//     default: Date.now
//   }
// });

// // ✅ Create and export the model properly
// const ChatRoom = mongoose.model('ChatRoom', ChatRoomSchema);
// export default ChatRoom;
import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true,
    trim: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  read: {
    type: Boolean,
    default: false
  }
}, { _id: true });

const ChatRoomSchema = new mongoose.Schema({
  postId: {
    type: mongoose.Schema.Types.ObjectId, // ✅ Changed back to ObjectId
    ref: 'Post',
    required: true
  },
  postOwner: {
    type: mongoose.Schema.Types.ObjectId, // ✅ Changed back to ObjectId
    ref: 'User',
    required: true
  },
  claimer: {
    type: mongoose.Schema.Types.ObjectId, // ✅ Changed back to ObjectId
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'closed'],
    default: 'active' // ✅ Default to active for testing
  },
  messages: [MessageSchema],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// ✅ Index for faster queries
ChatRoomSchema.index({ postOwner: 1, claimer: 1 });
ChatRoomSchema.index({ status: 1, updatedAt: -1 });

const ChatRoom = mongoose.model('ChatRoom', ChatRoomSchema);
export default ChatRoom;