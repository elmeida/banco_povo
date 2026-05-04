FROM node:20-bookworm AS build

WORKDIR /app

COPY package*.json ./
RUN npm install --unsafe-perm

COPY . .

# Corrige permissão dos executáveis do Vite e outros binários locais
RUN chmod -R +x node_modules/.bin

# Ajuste esta variável se o frontend usar VITE_API_URL
ARG VITE_API_URL=http://localhost:3001
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

FROM nginx:stable-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]