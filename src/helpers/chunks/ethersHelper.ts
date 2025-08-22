import { ethers } from "ethers";

interface VerifyUserSignatureParams {
  address: string;
  sign: string;
  message: string;
}

export const verifyUserSignature = ({
  address,
  sign,
  message,
}: VerifyUserSignatureParams): boolean => {
  if (!address || !sign || !message) {
    return false;
  }

  try {
    const _address = ethers.verifyMessage(message, sign);
    return _address === address;
  } catch (error) {
    console.error("Error verifying user signature:", error);
    return false;
  }
};
