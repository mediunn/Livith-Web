import type { ReactNode, SyntheticEvent } from "react";
import TabContext from "@mui/lab/TabContext";
import TabPanel from "@mui/lab/TabPanel";
import ConcertTabList from "../../../shared/ui/Tab/ConcertTabList";

interface ConcertDetailTabsProps {
  value: string;
  onChange: (event: SyntheticEvent, value: string) => void;
  stickyTop: number;
  commentCount?: number;
  onArtistTabClick?: () => void;
  onDetailTabClick?: () => void;
  onSetlistTabClick?: () => void;
  artist: ReactNode;
  details: ReactNode;
  setlists: ReactNode;
  comments: ReactNode;
}

export default function ConcertDetailTabs({
  value,
  onChange,
  stickyTop,
  commentCount,
  onArtistTabClick,
  onDetailTabClick,
  onSetlistTabClick,
  artist,
  details,
  setlists,
  comments,
}: ConcertDetailTabsProps) {
  const tabs = [
    { label: "아티스트 상세", value: "1", onClick: onArtistTabClick },
    { label: "콘서트 상세", value: "2", onClick: onDetailTabClick },
    { label: "셋리스트", value: "3", onClick: onSetlistTabClick },
    {
      label: (
        <div className="flex">
          <p>소통·댓글</p>
          {commentCount !== undefined && (
            <p className="pl-2 text-mainYellow30 text-Body2-sm font-semibold">
              {commentCount}
            </p>
          )}
        </div>
      ),
      value: "4",
    },
  ];

  return (
    <TabContext value={value}>
      <ConcertTabList
        tabs={tabs}
        value={value}
        onChange={onChange}
        stickyTop={stickyTop}
        scrollable
      />
      <TabPanel value="1" sx={{ padding: 0 }}>
        {artist}
      </TabPanel>
      <TabPanel value="2" sx={{ padding: 0 }}>
        {details}
      </TabPanel>
      <TabPanel value="3" sx={{ padding: 0 }}>
        {setlists}
      </TabPanel>
      <TabPanel value="4" sx={{ padding: 0 }}>
        {comments}
      </TabPanel>
    </TabContext>
  );
}
