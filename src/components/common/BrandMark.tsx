import React from 'react';
import { Image } from 'expo-image';

export const BrandMark: React.FC<{ size: number }> = ({ size }) => (
  <Image
    source={require('../../../assets/brand-mark.png')}
    style={{ width: size, height: size }}
    contentFit="contain"
    accessibilityLabel="Godless Duo logo"
  />
);
