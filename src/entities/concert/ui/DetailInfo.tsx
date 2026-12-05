import AlarmIcon from "../../../shared/assets/AlarmIcon.svg";
import AlarmFillIcon from "../../../shared/assets/AlarmFillIcon.svg";
import { useState } from "react";
import { ConcertStatus } from "../types";
import { useRecoilState } from "recoil";
import { userState } from "../../../shared/lib/recoil/atoms/userState";
import LoginModal from "../../../features/auth/ui/LoginModal";
import ConcertMoreBtn from "../../../shared/ui/ConcertMoreButton/ConcertMoreButton";
import { usePostInterestConcert } from "../../../features/interest/model/usePostInterestConcert";
import { useDeleteInterestConcert } from "../../../features/interest/model/useDeleteInterestConcert";
import { useInterestConcertExists } from "../../../features/interest/model/useInterestConcertExists";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import CompleteToast from "../../../shared/ui/Toast/CompleteToast";
import ErrorToast from "../../../shared/ui/Toast/ErrorToast";

import ConcertDetailHeader from "./ConcertDetailHeader";

interface DetailInfoProps {
  id: string;
  imageUrl: string;
  artist: string;
  title: string;
  date: string;
  venue: string;
  label: string;
  status: string;
}

function DetailInfo({
  id,
  imageUrl,
  artist,
  title,
  date,
  venue,
  label,
  status,
}: DetailInfoProps) {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const postMutation = usePostInterestConcert();
  const deleteMutation = useDeleteInterestConcert();
  const queryClient = useQueryClient();

  const [user] = useRecoilState(userState);

  const targetId = Number(id);

  const { data: interestExistsData } = useInterestConcertExists(
    targetId,
    !!user,
  );

  const isInterested = interestExistsData?.data?.isInterested ?? false;
  const isPending = postMutation.isPending || deleteMutation.isPending;

  const handleToggleInterest = async () => {
    window.amplitude.track("confirm_change_interest");

    if (!Number.isFinite(targetId) || targetId <= 0) {
      return;
    }

    const accessToken = localStorage.getItem("accessToken") ?? "";

    const mutation = isInterested ? deleteMutation : postMutation;

    mutation.mutate(
      { concertId: targetId, accessToken },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["interestConcertExists", targetId],
          });
          queryClient.invalidateQueries({
            queryKey: ["interest-concerts"],
          });
          toast.dismiss();
          toast(
            <CompleteToast
              message={
                isInterested
                  ? "소식을 받을 공연이 해제되었어요"
                  : "소식을 받을 공연이 추가되었어요"
              }
            />,
            {
              position: "top-center",
              autoClose: 100,
              pauseOnFocusLoss: false,
            },
          );
        },
        onError: () => {
          toast(
            <ErrorToast
              message={
                isInterested
                  ? "소식을 받을 공연 해제에 실패했어요"
                  : "소식을 받을 공연 추가에 실패했어요"
              }
            />,
            {
              position: "top-center",
              autoClose: 100,
              pauseOnFocusLoss: false,
            },
          );
        },
      },
    );
  };

  return (
    <ConcertDetailHeader
      imageUrl={imageUrl}
      artist={artist}
      title={title}
      date={date}
      venue={venue}
      label={label}
    >
      {status !== ConcertStatus.CANCELED &&
        status !== ConcertStatus.COMPLETED && (
          <ConcertMoreBtn
            label={isInterested ? "소식 받는 중" : "소식 받기"}
            icon={isInterested ? AlarmFillIcon : AlarmIcon}
            right={16}
            top={0}
            disabled={isPending}
            iconPosition="left"
            onClick={async () => {
              window.amplitude.track("click_interest_concert_detail");
              if (user) {
                await handleToggleInterest();
              } else {
                setIsLoginModalOpen(true);
              }
            }}
          />
        )}

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        type="interestConcert"
      />
    </ConcertDetailHeader>
  );
}

export default DetailInfo;
