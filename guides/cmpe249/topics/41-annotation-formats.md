# Annotation Formats (PASCAL VOC, COCO, YOLO, KITTI)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Object detection benchmarks and toolchains store bounding boxes in incompatible numeric and file-layout conventions. Mixing conventions silently corrupts coordinates and intersection over union (IoU) calculations because the same four numbers carry different geometric meanings across formats.

| Format | File layout | Bounding-box representation | Units |
| :--- | :--- | :--- | :--- |
| PASCAL VOC | One XML file per image | $[x_{\min}, y_{\min}, x_{\max}, y_{\max}]$ | Absolute pixels |
| COCO | One JSON file per split (images, annotations, categories) | $[x_{\min}, y_{\min}, w, h]$ | Absolute pixels |
| YOLO | One TXT file per image | $[\text{class\_id}, x_c / W, y_c / H, w / W, h / H]$ | Normalized to $[0, 1]$ |
| KITTI | One TXT label file plus one calibration file per image | 15 fields: `type`, `truncated`, `occluded`, `alpha`, 2D bbox ($4$ values), 3D `dimensions` $(h, w, l)$, 3D `location` $(x, y, z)$, `rotation_y` | Mixed (pixels for 2D, meters for 3D, radians for angles) |

**Critical trap: You Only Look Once (YOLO) normalization.** YOLO divides center coordinates and box extents by the image width $W$ and height $H$, producing fractional values in $[0, 1]$. Computing pixel-space IoU or converting to VOC/COCO requires multiplying $x_c$ and $w$ by $W$, and $y_c$ and $h$ by $H$, to recover pixel coordinates. Comparing raw YOLO boxes directly is only valid when both boxes belong to images of identical pixel dimensions.

**Conversion formulas.** Converting COCO $[x_{\min}, y_{\min}, w, h]$ to VOC $[x_{\min}, y_{\min}, x_{\max}, y_{\max}]$ computes $x_{\max} = x_{\min} + w$ and $y_{\max} = y_{\min} + h$. Converting VOC to YOLO on an image of size $W \times H$ computes:

$$
w = x_{\max} - x_{\min}, \qquad h = y_{\max} - y_{\min}, \qquad x_c = x_{\min} + \frac{w}{2}, \qquad y_c = y_{\min} + \frac{h}{2}
$$

followed by normalizing $(x_c / W, y_c / H, w / W, h / H)$.

## Key Concepts

- **Corner vs. size conventions (VOC vs. COCO):** Both VOC and COCO use absolute pixels, but VOC's last two values specify the bottom-right corner $(x_{\max}, y_{\max})$ while COCO's specify box size $(w, h)$. Confusing these pairs or mixing inclusive ($1$-indexed or $+1$-pixel) and exclusive ($0$-indexed) pixel conventions shifts boxes and degrades IoU, especially on small objects.
- **Resolution independence in YOLO:** Normalized $[0, 1]$ labels remain valid if an image is uniformly resized, which is convenient for multi-scale training, but requires exact image dimensions $(W, H)$ whenever converting back to pixels.
- **Visual verification after conversion:** Format conversion bugs (swapped $W$ and $H$, wrong normalization denominator, or top-left vs. center confusion) show up immediately as visibly shifted or mis-scaled boxes when rendering roughly $100$ random converted samples, well before they can be diagnosed from aggregate mean average precision (mAP) drops.
- **KITTI multi-modal richness:** KITTI combines stereo cameras, Velodyne light detection and ranging (LiDAR), and GPS/IMU to support 2D detection, 3D detection, tracking, stereo, optical flow, and odometry. Each label line encodes visibility (`truncated`, `occluded`), observation angle (`alpha`), a 2D pixel box, 3D box dimensions $(h, w, l)$ in meters, 3D center `location` $(x, y, z)$ in camera coordinates, and yaw `rotation_y` around the camera vertical axis.

### ELI5

The same four numbers can mean different things depending on the file format. PASCAL VOC gives the top-left and bottom-right corners in pixels. COCO gives the top-left corner plus width and height in pixels. YOLO gives the box center, width, and height as fractions of the image size. If you mix them up, your boxes land in the wrong place and your overlap scores are wrong. Converting means doing a little arithmetic with the image size, and drawing a hundred or so converted boxes is a quick way to catch mistakes.

## Worked Examples

**COCO to PASCAL VOC conversion:**

Given COCO box $[x_{\min}, y_{\min}, w, h] = [100, 200, 50, 80]$:

$$
x_{\max} = 100 + 50 = 150, \qquad y_{\max} = 200 + 80 = 280
$$

The equivalent PASCAL VOC box is $[100, 200, 150, 280]$.

**PASCAL VOC to YOLO conversion ($W = 640$, $H = 480$, class index $0 $):**

Given VOC box $[100, 200, 150, 280]$:

$$
w = 150 - 100 = 50, \qquad h = 280 - 200 = 80
$$

$$
x_c = 100 + \frac{50}{2} = 125, \qquad y_c = 200 + \frac{80}{2} = 240
$$

Normalizing by $W = 640$ and $H = 480$:

$$
\frac{x_c}{W} = \frac{125}{640} \approx 0.195, \qquad \frac{y_c}{H} = \frac{240}{480} = 0.500, \qquad \frac{w}{W} = \frac{50}{640} \approx 0.078, \qquad \frac{h}{H} = \frac{80}{480} \approx 0.167
$$

The resulting YOLO label line is `0 0.195 0.500 0.078 0.167`.

## Practice Questions

**Q1.** What four values define a PASCAL VOC box, and how do they differ from a COCO box?
> **Answer:** VOC stores $[x_{\min}, y_{\min}, x_{\max}, y_{\max}]$ (top-left and bottom-right corners in absolute pixels), whereas COCO stores $[x_{\min}, y_{\min}, w, h]$ (top-left corner plus width and height in absolute pixels).

**Q2.** Why is computing pixel-space IoU directly from raw YOLO boxes invalid in general?
> **Answer:** YOLO coordinates are normalized by each image's own width $W$ and height $H$ into $[0, 1]$. Unless two boxes come from images of identical pixel dimensions, their normalized values sit on different scales and must first be multiplied by $W$ and $H$ to recover pixel coordinates.

**Q3.** Convert the COCO box $[100, 200, 50, 80]$ into PASCAL VOC format.
> **Answer:** Keeping $x_{\min} = 100$ and $y_{\min} = 200$, compute $x_{\max} = 100 + 50 = 150$ and $y_{\max} = 200 + 80 = 280$, giving $[100, 200, 150, 280]$.

**Q4.** When converting a VOC box to YOLO format, which steps are needed and why do they require the image size?
> **Answer:** The converter computes the width and height from the corners, shifts the reference point from the top-left corner to the box center, and then normalizes x values and widths by $W$ and y values and heights by $H$. The image size is required because YOLO values are fractions of the image dimensions, so the same pixel box gives different YOLO numbers on images of different sizes.

**Q5.** What makes KITTI's annotation format structurally different from VOC, COCO, and YOLO?
> **Answer:** Beyond a 2D pixel bounding box, each KITTI label line stores $15$ attributes including truncation and occlusion states, observation angle `alpha`, 3D box dimensions $(h, w, l)$ in meters, 3D location $(x, y, z)$ in camera coordinates, and yaw `rotation_y`, paired with a per-frame calibration file for 3D perception.

---
