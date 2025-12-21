import { Injectable } from "@nestjs/common";
import ConversationModel from "../models/Conversation";
import UserModel from "../models/User"; 

@Injectable()
export class ConversationsService {
  async getByUser(userId: string) {
    const conversations = await ConversationModel.find({
      members: { $in: [userId] },
    })
      .sort({ updatedAt: -1 })
      .lean();

    return await Promise.all(
      conversations.map(async (c: any) => {
        // Lấy user còn lại
        const otherUserId = c.members.find(
          (m: string) => m !== userId
        );

        //  Query Mongo User
        const otherUser = otherUserId
          ? await UserModel.findOne({ userId: otherUserId }).lean()
          : null;

        return {
          roomId: c.roomId,
          members: c.members,
          lastMessage: c.lastMessage || "",
          updatedAt: c.updatedAt,
          unreadCount: c.unread?.[userId] || 0,
          otherUserId,
          otherUserName: otherUser?.name || otherUserId,
          otherUserAvatar: otherUser?.avatar || null,
        };
      })
    );
  }
}
