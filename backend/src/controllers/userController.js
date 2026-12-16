import User from "../models/User.js";

export const searchUsers = async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const query = req.query.q?.trim();

    if (!query || query.length < 1) {
      return res.status(200).json([]);
    }

    if (query.length > 100) {
      return res.status(400).json({
        message: "Search query is too long",
      });
    }

    // Escape special regex characters.
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const users = await User.find({
      isActive: true,
      _id: { $ne: currentUserId },
      $or: [
        { name: { $regex: escapedQuery, $options: "i" } },
        { email: { $regex: escapedQuery, $options: "i" } },
      ],
    })
      .select("_id name email")
      .sort({ name: 1 })
      .limit(10)
      .lean();

    const formattedUsers = users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    }));

    return res.status(200).json(formattedUsers);
  } catch (error) {
    console.error("Search users error:", error);

    return res.status(500).json({
      message: "Failed to search users",
    });
  }
};
