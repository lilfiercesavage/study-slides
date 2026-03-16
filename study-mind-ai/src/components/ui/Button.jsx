import React from 'react';
import './Button.css';

const Button = ({ children, variant = 'primary', className = '', isLoading, ...props }) => {
  return (
    <button 
      className={`btn btn-${variant} ${className} ${isLoading ? 'btn-loading' : ''}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? <span className="spinner"></span> : children}
    </button>
  );
};

export default Button;
