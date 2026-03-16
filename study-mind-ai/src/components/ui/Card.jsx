import React from 'react';
import './Card.css';

const Card = ({ children, className = '', glow = false, ...props }) => {
  return (
    <div 
      className={`glass-card ${glow ? 'card-glow' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
