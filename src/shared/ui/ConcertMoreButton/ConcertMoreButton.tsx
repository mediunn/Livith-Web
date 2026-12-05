interface ConcertMoreButtonProps {
  label: string;
  icon?: string;
  onClick?: () => void;
  disabled?: boolean;
  right?: number;
  top?: number;
  iconPosition: "left" | "right";
}

function ConcertMoreButton({
  label,
  icon,
  onClick,
  disabled = false,
  right,
  top,
  iconPosition,
}: ConcertMoreButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`absolute top-${top} right-0 z-10  mt-16 mr-16 mr-${right} bg-grayScaleBlack100 hover:bg-grayScaleBlack80 rounded-8 backdrop-blur-sm
        shadow-[0_0_6px] shadow-grayScaleBlack100/30 border-none cursor-pointer`}
    >
      <div className="px-12 py-8 flex items-center">
        {icon && iconPosition === "left" && (
          <img src={icon} className="w-24 h-24" />
        )}
        <p className="pl-4 pr-4 text-grayScaleBlack50 text-Caption1-sm font-semibold font-NotoSansKR">
          {label}
        </p>
        {icon && iconPosition === "right" && (
          <img src={icon} className="w-24 h-24" />
        )}
      </div>
    </button>
  );
}

export default ConcertMoreButton;
