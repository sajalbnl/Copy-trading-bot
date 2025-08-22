export const addSubscription = (
  chatId: string,
  address: string,
  userInfo?: {
    username?: string;
    firstName?: string;
    lastName?: string;
  }
) => {
  const username = userInfo?.username ? `'${userInfo.username}'` : "NULL";
  const firstName = userInfo?.firstName ? `'${userInfo.firstName}'` : "NULL";
  const lastName = userInfo?.lastName ? `'${userInfo.lastName}'` : "NULL";

  return `
  INSERT INTO telegram_subscriptions (chat_id, address, username, first_name, last_name) 
  VALUES ('${chatId}', '${address}', ${username}, ${firstName}, ${lastName})
  ON CONFLICT (chat_id, address) DO UPDATE SET 
    username = EXCLUDED.username,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    uat = CURRENT_TIMESTAMP
  `;
};

export const removeSubscription = (chatId: string, address: string) => {
  return `
  DELETE FROM telegram_subscriptions 
  WHERE chat_id = '${chatId}' AND address = '${address}'
  `;
};

export const getSubscriptionsByAddress = (address: string) => {
  return `
  SELECT chat_id FROM telegram_subscriptions 
  WHERE address = '${address}'
  `;
};

export const getSubscriptionsByChatId = (chatId: string) => {
  return `
  SELECT address FROM telegram_subscriptions 
  WHERE chat_id = '${chatId}'
  `;
};

export const getAllSubscriptions = () => {
  return `
  SELECT chat_id, address FROM telegram_subscriptions
  `;
};

export const isSubscribed = (chatId: string, address: string) => {
  return `
  SELECT id FROM telegram_subscriptions 
  WHERE chat_id = '${chatId}' AND address = '${address}'
  `;
};
