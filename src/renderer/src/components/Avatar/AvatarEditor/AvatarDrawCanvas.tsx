import type { AvatarDrawState } from "@components/Avatar/useAvatarDraw";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { ReactSketchCanvas } from "react-sketch-canvas";

interface Props {
  draw: AvatarDrawState;
  canvasSize: number | string;
}

export const AvatarDrawCanvas = observer(({ draw, canvasSize }: Props) => {
  const canvasDimension =
    typeof canvasSize === "number" ? `${canvasSize}px` : canvasSize;

  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      css={{
        pointerEvents: draw.saving ? "none" : "all",
        filter: draw.saving ? "blur(4px)" : "none",
        maxWidth: "100%"
      }}
    >
      <ReactSketchCanvas
        ref={draw.canvasRef}
        strokeColor={draw.brushColor}
        strokeWidth={draw.size}
        eraserWidth={draw.size}
        canvasColor={draw.backgroundColor}
        onChange={draw.onPathsChange}
        width={canvasDimension}
        height={canvasDimension}
        svgStyle={{ borderRadius: "50%" }}
        style={{ borderRadius: "50%" }}
        withTimestamp
        readOnly={draw.saving}
        exportWithBackgroundImage
      />
    </Stack>
  );
});
