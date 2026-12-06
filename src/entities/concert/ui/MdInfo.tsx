import MdSlide from "../../../entities/concert/ui/MdSlide";
import ConcertRightArrow from "../../../shared/assets/ConcertRightArrow.svg";
import { Md } from "../api/getMd";

type MdInfoProps = {
  mdList: Md[];
  mdCount: number;
  onOpenMd?: () => void;
};

function MdInfo({ mdList, mdCount, onOpenMd }: MdInfoProps) {
  return (
    <>
      <div>
        <div className="pt-30 pb-20 px-16 relative">
          <div className="flex">
            <div className="inline-flex items-center justify-center bg-mainYellow30 rounded-4">
              <p className="px-7 text-grayScaleBlack100 text-Body1-sm font-semibold font-NotoSansKR">
                {mdCount}건
              </p>
            </div>
            <p className="ml-4 text-grayScaleWhite text-Body1-sm font-semibold font-NotoSansKR">
              의 MD 정보를
            </p>
          </div>
          <p className="text-grayScaleWhite text-Body1-sm font-semibold font-NotoSansKR">
            한 눈에 확인해요
          </p>
          {mdList.length > 1 && (
            <button
              className="absolute bottom-20 right-16 w-24 h-24 bg-transparent border-none p-0 cursor-pointer"
              aria-label="MD 상세 보기"
              disabled={!onOpenMd}
              onClick={onOpenMd}
            >
              <img src={ConcertRightArrow} className="w-full h-full" />
            </button>
          )}
        </div>

        {mdList.length > 0 && <MdSlide mdList={mdList} />}
      </div>
    </>
  );
}

export default MdInfo;
