import type { ReactNode } from "react";
import ProfileIcon from "../../../shared/assets/ProfileIcon.svg";

interface CommentCardProps {
  nickname: string;
  content: string;
  action?: ReactNode;
}

export default function CommentCard({
  nickname,
  content,
  action,
}: CommentCardProps) {
  return (
    <div className="px-16 py-21 bg-grayScaleBlack90 rounded-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center">
          <img src={ProfileIcon} alt="" className="w-32 h-32" />
          <p className="pl-8 text-grayScaleBlack30 text-Body3-sm font-semibold font-NotoSansKR">
            {nickname}
          </p>
        </div>
        {action}
      </div>
      <p className="pt-12 text-grayScaleWhite text-Body2-re font-regular font-NotoSansKR break-words whitespace-pre-wrap">
        {content}
      </p>
    </div>
  );
}
