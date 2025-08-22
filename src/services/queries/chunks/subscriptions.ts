export const getSubscriptionByUserId = (userId: string) => {
  return `SELECT * FROM subscriptions WHERE user_id = ${userId}`;
};

export const addSubscription = (userId: string) => {
  return `INSERT INTO subscriptions (user_id) VALUES (${userId})`;
};

export const getSubscribedUsers = () => {
  return `SELECT u.address AS "userAddress"
   FROM subscriptions 
   LEFT JOIN users u ON subscriptions.user_id = u.id`;
};
