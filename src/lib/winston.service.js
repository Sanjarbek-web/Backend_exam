const winston = require('winston');
const path = require('path');


const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),

    new winston.transports.File({
      filename: path.join(process.cwd(),'src','logs','error.log'),
      level: 'error',
      maxsize: 5 * 1024 * 1024,    
      maxFiles: 5,                  
      tailable: true,
      zippedArchive: true
    }),

    new winston.transports.File({
      filename: path.join(process.cwd(),'src','logs', 'warn.log'),
      level: 'warn',
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
      tailable: true,
      zippedArchive: true
    }),

    new winston.transports.File({
      filename: path.join(process.cwd(),'src','logs', 'combined.log'),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
      tailable: true,
      zippedArchive: true
    })
  ]
});

module.exports = logger;