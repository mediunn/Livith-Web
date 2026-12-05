import ConcertInfoCarouselArrow from "../shared/assets/ConcertInfoCarouselArrow.svg";
import EmptyConcertInfoIcon from "../shared/assets/EmptyConcertInfoIcon.svg";
import { ChipInfo } from "../shared/ui/ChipInfo/ChipInfo";

type MainImageCarouselSlideProps = {
  category: string;
  content: string;
  imageUrl: string;
  ticketUrl: string;
  onTicketClick?: () => void;
};

function ConcertInfoCarouselSlide({
  category,
  content,
  imageUrl,
  ticketUrl,
  onTicketClick,
}: MainImageCarouselSlideProps) {
  const handleClick = () => {
    if (!ticketUrl) return;
    if (onTicketClick) onTicketClick();
    else window.open(ticketUrl, "_blank");
  };

  return (
    <div className="relative w-full h-274 rounded-8" onClick={handleClick}>
      <div className="h-274 absolute inset-0 bg-gradient-to-t from-grayScaleBlack100 to-transparent opacity-90"></div>
      {imageUrl ? (
        <img
          src={imageUrl}
          className="w-full h-full object-cover rounded-8"
          onError={(e) => {
            e.currentTarget.src = EmptyConcertInfoIcon;
          }}
        />
      ) : (
        <img
          src={EmptyConcertInfoIcon}
          className="w-full h-full object-cover rounded-8"
        />
      )}

      <div className="absolute bottom-53 px-26">
        <ChipInfo label={category} textStyle="caption1Bold" />

        <p className="pt-10 text-grayScaleWhite text-Body2-md font-medium font-NotoSansKR">
          {content}
        </p>
      </div>
    </div>
  );
}

export default ConcertInfoCarouselSlide;
