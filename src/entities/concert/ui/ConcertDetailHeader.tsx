import type { ReactNode } from "react";
import EmptyConcertImageIcon from "../../../shared/assets/EmptyConcertImageIcon.svg";
import ConcertDateIcon from "../../../shared/assets/ConcertDateIcon.svg";
import ConcertVenueIcon from "../../../shared/assets/ConcertVenueIcon.svg";
import HotConcertChipIcon from "../../../shared/assets/HotConcertChipIcon.svg";
import { getImageSrc } from "../../../shared/utils/getImageSrc";
import { ChipBadge } from "../../../shared/ui/ChipBadge/ChipBadge";

interface ConcertDetailHeaderProps {
  imageUrl: string;
  artist: string;
  title: string;
  date: string;
  venue: string;
  label: string;
  children?: ReactNode;
}

export default function ConcertDetailHeader({
  imageUrl,
  artist,
  title,
  date,
  venue,
  label,
  children,
}: ConcertDetailHeaderProps) {
  return (
    <div className="w-full h-337 relative">
      {children}
      <div className="h-337 absolute inset-0 bg-grayScaleBlack100 opacity-70"></div>
      {imageUrl ? (
        <img
          src={getImageSrc(imageUrl)}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src = EmptyConcertImageIcon;
          }}
        />
      ) : (
        <img
          src={EmptyConcertImageIcon}
          className="w-full h-full object-cover"
        />
      )}
      <div className="absolute bottom-28 left-0 w-full px-16">
        {label && <ChipBadge label={label} icon={HotConcertChipIcon} />}
        <p className="pt-10 text-grayScaleWhite text-Head1-sm font-semibold font-NotoSansKR">
          {title}
        </p>
        <p className="pt-10 text-grayScaleBlack30 text-Body2-md font-medium font-NotoSansKR">
          {artist}
        </p>

        <div className="pt-10 flex items-center">
          <img src={ConcertDateIcon} className="w-24 h-24" />
          <p className="pl-4 text-grayScaleBlack50 text-Body4-re font-regular font-NotoSansKR">
            {date}
          </p>
        </div>

        <div className="pt-4 flex items-center">
          <img src={ConcertVenueIcon} className="w-24 h-24" />
          <p className="pl-4 text-grayScaleBlack50 text-Body4-re font-regular font-NotoSansKR">
            {venue}
          </p>
        </div>
      </div>
    </div>
  );
}
