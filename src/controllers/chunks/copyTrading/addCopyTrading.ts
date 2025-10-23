import { Request, Response } from "express";
import { copyTradingService } from "../../../services/chunks/CopyTradingService";

export const addCopyTrading = async (req: Request, res: Response) => {
  try {
    const {
      leaderAddress,
      followerAddress,
      followerPrivateKey,
      sizeMultiplier = 1.0,
      maxPositionSize,
      enabled = true,
    } = req.body;

    // Validate required fields
    if (!leaderAddress || !followerAddress || !followerPrivateKey) {
      return res.status(400).json({
        error: "Missing required fields",
      });
    }

    // Add copy trading configuration
    copyTradingService.addCopyConfig({
      leaderAddress,
      followerAddress,
      followerPrivateKey,
      sizeMultiplier,
      maxPositionSize,
      enabled,
    });

    return res.status(200).json({
      message: "Copy trading configuration added successfully",
    });
  } catch (error) {
    console.error("Error adding copy trading config:", error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
};
