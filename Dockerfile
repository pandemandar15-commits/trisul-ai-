# multi-stage not needed, project is small
FROM node:20-alpine
WORKDIR /app
# copy everything (including server and jsx)
COPY . .
# expose port and default secret placeholder
ENV TRISUL_SECRET=changeme
EXPOSE 3000
CMD ["node","server.mjs"]