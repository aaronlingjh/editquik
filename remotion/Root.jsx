import React from 'react';
import { Composition } from 'remotion';
import {
  KineticHook,
  LowerThird,
  PriceDrop,
  WordCaptions,
} from './compositions/MotionTemplates.jsx';

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="KineticHook"
        component={KineticHook}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          title: 'STOP SCROLLING',
          subtitle: 'Watch this in 3 seconds',
          accentColor: '#00dae4',
          textColor: '#ffffff',
          bgColor: 'transparent',
        }}
      />
      <Composition
        id="LowerThird"
        component={LowerThird}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          name: 'EditQuik Studio',
          role: 'AI Video Director',
          accentColor: '#00dae4',
          bgColor: 'transparent',
        }}
      />
      <Composition
        id="PriceDrop"
        component={PriceDrop}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          oldPrice: '$99',
          newPrice: '$29',
          badge: 'LIMITED OFFER',
          accentColor: '#f59e0b',
          bgColor: 'transparent',
        }}
      />
      <Composition
        id="WordCaptions"
        component={WordCaptions}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          words: ['Create', 'viral', 'motion', 'graphics', 'fast'],
          accentColor: '#00dae4',
          textColor: '#ffffff',
          bgColor: 'transparent',
        }}
      />
    </>
  );
};
