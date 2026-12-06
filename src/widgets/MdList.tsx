import MdCard from "../entities/concert/ui/MdCard";
import { useMd } from "../entities/concert/model/useMd";
import type { Md } from "../entities/concert/api/getMd";

interface MdListProps {
  concertId?: number;
  ticketUrl: string;
}

export function MdList({ concertId, ticketUrl }: MdListProps) {
  const { data: mdList = [] } = useMd(concertId ?? null);
  return <MdGrid mdList={mdList} ticketUrl={ticketUrl} />;
}

export function MdGrid({
  mdList,
  ticketUrl,
  onTicketClick,
}: { mdList: Md[] | null; ticketUrl: string; onTicketClick?: () => void }) {
  return (
    <div className="mt-18 grid grid-cols-3 gap-x-10 gap-y-24 mx-16">
      {mdList?.map((md) => (
        <div key={md.id}>
          <MdCard
            imgUrl={md.imgUrl}
            name={md.name}
            price={md.price}
            ticketUrl={ticketUrl}
            onTicketClick={onTicketClick}
          />
        </div>
      ))}
    </div>
  );
}

export default MdList;
