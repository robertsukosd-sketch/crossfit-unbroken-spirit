import React from 'react';

const LOGO_URL = "/media/042a96e1b_logo-horizontal-white.svg";

export default function Logo({ size = 44, className = '' }) {
  return (
    <img
      src={LOGO_URL}
      alt="CrossFit Unbroken Spirit"
      className={`flex-shrink-0 object-contain ${className}`}
      style={{ height: `${size}px`, width: 'auto' }}
    />
  );
}