# Use official Node.js 18 image
FROM node:18-slim

# Create app directory
WORKDIR /usr/src/app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy entire project
COPY . ./

# Build TypeScript
RUN npm run build

# Expose the port your bot listens on
EXPOSE 3000

# Start the compiled app
CMD ["node", "dist/index.js"]
