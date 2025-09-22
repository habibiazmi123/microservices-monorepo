import logger from './logger';

const morganFormat = ':method :url :status :res[content-length] - :response-time ms';

const stream = {
  write: (message: string) => {
  
    logger.info(message.trim());
  },
};

export { morganFormat, stream };