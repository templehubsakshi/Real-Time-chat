import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
    },
    location: {
      type: String,
    },
    category: {
      type: String,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // link each post to its creator
    },
    status: {
      type: String,
      enum: ["lost", "found", "returned"],
      default: "lost",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Post", postSchema);
