import { useLayoutEffect, useRef, useState } from 'react';

// The source key owns both success and failure, including an A → B → A retry.
export function AvatarImage({ src }: { src: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<'pending' | 'ready' | 'failed'>('pending');

  useLayoutEffect(() => {
    // A cached image can finish before hydration attaches the load listener.
    if (image.current?.complete && image.current.naturalWidth > 0) setStatus('ready');
  }, []);

  if (status === 'failed') return null;
  return (
    <img
      ref={image}
      className="ui-avatar__image"
      data-ready={status === 'ready' ? '' : undefined}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onLoad={() => setStatus('ready')}
      onError={() => setStatus('failed')}
    />
  );
}
