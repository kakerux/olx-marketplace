// FrontEnd/src/components/ChatThumb.jsx
// The small ad photo with the other person's initial in a circle at its corner.
// <ChatThumb ad={conversation.ad} name={conversation.other.name} />

import { ImageOff } from 'lucide-react';
import { API_URL } from '../config';

const ChatThumb = ({ ad, name, size = 'size-[52px]' }) => (
  <span className="relative shrink-0">
    <span className={`grid ${size} place-items-center overflow-hidden rounded-md bg-tint text-muted`}>
      {ad.image ? (
        <img src={`${API_URL}${ad.image}`} alt="" className="size-full object-cover" />
      ) : (
        <ImageOff size={20} aria-hidden="true" />
      )}
    </span>
    <span
      aria-hidden="true"
      className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full border-2 border-white bg-brand text-[11px] font-bold text-white"
    >
      {(name || 'O')[0].toUpperCase()}
    </span>
  </span>
);

export default ChatThumb;