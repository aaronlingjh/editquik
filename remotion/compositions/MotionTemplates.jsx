import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

const baseFont =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const KineticHook = ({
  title = 'STOP SCROLLING',
  subtitle = 'Watch this in 3 seconds',
  accentColor = '#00dae4',
  textColor = '#ffffff',
  bgColor = 'transparent',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 180, mass: 0.7 },
  });
  const exit = interpolate(
    frame,
    [durationInFrames - 12, durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const subOpacity = interpolate(frame, [10, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subY = interpolate(frame, [10, 22], [24, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 72,
        fontFamily: baseFont,
      }}
    >
      <div
        style={{
          opacity: exit,
          transform: `scale(${0.72 + enter * 0.28})`,
          textAlign: 'center',
          marginTop: -220,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '22px 44px',
            borderRadius: 24,
            background: 'rgba(10, 14, 20, 0.86)',
            border: `4px solid ${accentColor}`,
            boxShadow: `0 0 42px ${accentColor}66`,
          }}
        >
          <div
            style={{
              fontSize: 82,
              fontWeight: 900,
              letterSpacing: -1.5,
              color: textColor,
              lineHeight: 1.05,
              textTransform: 'uppercase',
            }}
          >
            {title}
          </div>
        </div>
        {subtitle ? (
          <div
            style={{
              marginTop: 26,
              opacity: subOpacity,
              transform: `translateY(${subY}px)`,
              fontSize: 40,
              fontWeight: 700,
              color: accentColor,
              textShadow: '0 4px 18px rgba(0,0,0,0.75)',
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

export const LowerThird = ({
  name = 'EditQuik Studio',
  role = 'AI Video Director',
  accentColor = '#00dae4',
  bgColor = 'transparent',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const slide = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 140 },
  });
  const exit = interpolate(
    frame,
    [durationInFrames - 15, durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'flex-end',
        alignItems: 'flex-start',
        paddingLeft: 64,
        paddingBottom: 420,
        fontFamily: baseFont,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          opacity: exit,
          transform: `translateX(${(1 - slide) * -140}px)`,
        }}
      >
        <div
          style={{
            width: 12,
            borderRadius: 6,
            backgroundColor: accentColor,
            boxShadow: `0 0 24px ${accentColor}`,
            marginRight: 20,
          }}
        />
        <div
          style={{
            background: 'rgba(11, 14, 20, 0.85)',
            padding: '22px 38px',
            borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          <div
            style={{
              fontSize: 48,
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.15,
            }}
          >
            {name}
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 600,
              color: accentColor,
              marginTop: 6,
            }}
          >
            {role}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const PriceDrop = ({
  oldPrice = '$99',
  newPrice = '$29',
  badge = 'LIMITED OFFER',
  accentColor = '#f59e0b',
  bgColor = 'transparent',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 10, stiffness: 200 },
  });
  const strikeProgress = interpolate(frame, [14, 26], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const newPop = spring({
    frame: Math.max(0, frame - 20),
    fps,
    config: { damping: 9, stiffness: 220 },
  });
  const exit = interpolate(
    frame,
    [durationInFrames - 10, durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: baseFont,
      }}
    >
      <div
        style={{
          opacity: exit,
          transform: `scale(${pop})`,
          background: 'rgba(12, 14, 20, 0.9)',
          border: `4px solid ${accentColor}`,
          borderRadius: 32,
          padding: '40px 64px',
          textAlign: 'center',
          boxShadow: `0 18px 60px rgba(0,0,0,0.65)`,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            backgroundColor: accentColor,
            color: '#111827',
            fontSize: 28,
            fontWeight: 900,
            padding: '8px 22px',
            borderRadius: 999,
            marginBottom: 22,
          }}
        >
          {badge}
        </div>
        <div
          style={{
            position: 'relative',
            display: 'inline-block',
            fontSize: 64,
            fontWeight: 700,
            color: 'rgba(255,255,255,0.55)',
          }}
        >
          {oldPrice}
          <div
            style={{
              position: 'absolute',
              left: -8,
              top: '50%',
              height: 8,
              width: `${strikeProgress}%`,
              backgroundColor: '#ef4444',
              borderRadius: 4,
              transform: 'rotate(-8deg)',
            }}
          />
        </div>
        <div
          style={{
            marginTop: 12,
            fontSize: 124,
            fontWeight: 900,
            color: '#ffffff',
            lineHeight: 1,
            transform: `scale(${0.4 + newPop * 0.6})`,
            opacity: frame >= 20 ? 1 : 0,
            textShadow: `0 0 36px ${accentColor}99`,
          }}
        >
          {newPrice}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const WordCaptions = ({
  words = ['Create', 'viral', 'motion', 'graphics', 'fast'],
  accentColor = '#00dae4',
  textColor = '#ffffff',
  bgColor = 'transparent',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeWords = Array.isArray(words) && words.length ? words : ['EditQuik'];
  const framesPerWord = Math.max(8, Math.floor(durationInFrames / safeWords.length));
  const activeIdx = Math.min(
    safeWords.length - 1,
    Math.floor(frame / framesPerWord)
  );
  const localFrame = frame - activeIdx * framesPerWord;
  const bounce = spring({
    frame: localFrame,
    fps,
    config: { damping: 11, stiffness: 260, mass: 0.5 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 480,
        paddingLeft: 56,
        paddingRight: 56,
        fontFamily: baseFont,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '14px 20px',
          maxWidth: 940,
        }}
      >
        {safeWords.map((word, idx) => {
          const isActive = idx === activeIdx;
          return (
            <span
              key={`${word}-${idx}`}
              style={{
                fontSize: 64,
                fontWeight: 900,
                color: isActive ? accentColor : textColor,
                transform: isActive ? `scale(${1 + (bounce - 0.85) * 0.25})` : 'scale(1)',
                textShadow:
                  '0 6px 0 #000, 0 0 24px rgba(0,0,0,0.9)',
                WebkitTextStroke: '3px #000',
                lineHeight: 1.15,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
