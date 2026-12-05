import { reportConcertInfo, useIsConcertDetailWebView } from "./ConcertDetailWebViewContext";
import InstagramIcon from "../../../shared/assets/InstagramIcon.svg";
import TwitterIcon from "../../../shared/assets/TwitterIcon.svg";
import { formatDebutDate } from "../utils/formatDebutDate";
import EmptyArtistImageIcon from "../../../shared/assets/EmptyArtistImageIcon.svg";
import ChipState from "../../../shared/ui/ChipState/ChipState";
import { ChipInfo } from "../../../shared/ui/ChipInfo/ChipInfo";
import SmallReportBtn from "../../../shared/ui/SmallReportButton/SmallReportButton";
import { openConcertExternal } from "../../../shared/lib/webview/concertBridge";

interface ArtistInfoProps {
  concertId: number;
  artist: string;
  debutDate: string;
  category: string;
  detail: string;
  instagramUrl: string;
  twitterUrl: string;
  keywords: string[];
  imgUrl: string;
}

function ArtistInfo({
  artist,
  debutDate,
  category,
  detail,
  instagramUrl,
  twitterUrl,
  keywords,
  imgUrl,
}: ArtistInfoProps) {
  const isAppWebView = useIsConcertDetailWebView();
  const handleClick = () => {
    reportConcertInfo(isAppWebView, "click_report_artist_info");
  };

  return (
    <>
      <div className="mx-16">
        <div className="pt-30 pb-20 flex justify-between items-end">
          <p className="text-grayScaleWhite text-Body1-sm font-semibold font-NotoSansKR">
            아티스트 정보
            <br />
            함께 알아볼까요?
          </p>

          <SmallReportBtn
            onClick={handleClick}
            className="border border-solid border-grayScaleBlack80"
            label="정보 제보"
          />
        </div>

        <div>
          <div className="bg-grayScaleBlack90 rounded-8">
            {imgUrl && (
              <div className="relative w-full h-188">
                <img
                  src={imgUrl}
                  className="w-full h-full object-cover rounded-t-8"
                  onError={(e) => {
                    e.currentTarget.src = EmptyArtistImageIcon;
                  }}
                ></img>
              </div>
            )}

            <div className="px-16 py-16 ">
              <div className="relative">
                {category && (
                  <ChipInfo label={category} textStyle="caption1Bold" />
                )}
                <div className="flex justify-between items-end gap-10">
                  <p className="pt-8 text-grayScaleWhite text-Body2-sm font-semibold font-NotoSansKR">
                    {artist}
                  </p>
                  <div className="flex shrink-0">
                    {instagramUrl && (
                      <a
                        href={isAppWebView ? "#" : instagramUrl}
                        onClick={
                          isAppWebView
                            ? (event) => {
                                event.preventDefault();
                                openConcertExternal({ kind: "instagram", url: instagramUrl });
                              }
                            : undefined
                        }
                        target="_blank"
                        className="border-none cursor-pointer"
                      >
                        <img src={InstagramIcon} className="w-30 h-30" />
                      </a>
                    )}

                    {twitterUrl && (
                      <a
                        href={isAppWebView ? "#" : twitterUrl}
                        onClick={
                          isAppWebView
                            ? (event) => {
                                event.preventDefault();
                                openConcertExternal({ kind: "twitter", url: twitterUrl });
                              }
                            : undefined
                        }
                        target="_blank"
                        className="ml-10 border-none cursor-pointer"
                      >
                        <img src={TwitterIcon} className="w-30 h-30" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-12 w-full border-b border-dashed border-grayScaleBlack50" />

              <div>
                <p className="pt-12 text-grayScaleBlack30 text-Body4-md font-medium font-NotoSansKR">
                  {detail}
                </p>
                {debutDate && (
                  <div className="flex pt-20">
                    <p className="w-37 text-grayScaleBlack30 text-Body4-md font-medium font-NotoSansKR">
                      데뷔
                    </p>
                    <p className="text-grayScaleBlack50 text-Body4-md font-medium font-NotoSansKR">
                      {debutDate ? formatDebutDate(debutDate) : ""}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-13">
          {keywords.map(
            (keyword, index) =>
              keyword && (
                <ChipState
                  key={index}
                  label={keyword}
                  variant="keyword"
                  className="mr-4 mb-6"
                />
              ),
          )}
        </div>
      </div>
    </>
  );
}

export default ArtistInfo;
