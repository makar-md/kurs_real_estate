import swaggerAutogen from 'swagger-autogen'

//========== Swagger ==========//
const doc = {
  info: {
    title: 'real estate agency',
    description: 'Description'
  },
  host: `localhost:${process.env.SERVER_PORT || 3000}`
};
const outputFile = './swagger-output.json';
const endpointsFiles = ['./server.js'];
swaggerAutogen()(outputFile, endpointsFiles, doc);
//========== Swagger ==========//