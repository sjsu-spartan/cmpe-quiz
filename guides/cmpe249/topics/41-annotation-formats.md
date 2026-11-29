# Annotation Formats (PASCAL VOC, COCO, YOLO, KITTI)

## Overview

Different detection datasets and toolchains represent bounding boxes in different numeric formats, and mixing them up silently produces wrong results, since the same four numbers mean different things depending on the format.

| Format | Representation | Value type |
|---|---|---|
| PASCAL VOC | [x_min, y_min, x_max, y_max] | Absolute pixels |
| COCO | [x_min, y_min, width, height] | Absolute pixels |
| YOLO | [class, x_center/W, y_center/H, w/W, h/H] | Normalized to [0, 1] |
| KITTI | 15 attributes: type, truncated, occluded, alpha, 2D bbox (4 values), 3D dimensions (height, width, length), 3D location (x, y, z), rotation_y | Mixed (categorical, continuous, and geometric fields together) |

**Critical trap: YOLO's normalization.** YOLO format normalizes box coordinates by the image's width W and height H, producing fractional values in [0, 1] rather than pixel values. Computing IoU directly from raw YOLO-format values treats the coordinates as if they were already fractions of a shared, consistent scale, which is only valid if comparing two YOLO-format boxes from images of the exact same dimensions. In general, before computing a pixel-space IoU (or before converting to another format), YOLO values must first be un-normalized: multiply x_center by W, y_center by H, w by W, and h by H, to recover actual pixel-space coordinates.

**Format conversion examples.** Converting COCO's [x_min, y_min, width, height] to VOC's [x_min, y_min, x_max, y_max] requires computing x_max = x_min + width and y_max = y_min + height. Converting a VOC box to YOLO format on an image of known width W and height H requires first computing the box's center and dimensions in pixels, then dividing each by the corresponding image dimension.

## Key Concepts

- VOC and COCO are both absolute-pixel formats but differ in whether the second pair of numbers represents the bottom-right corner (VOC) or the width and height (COCO); this is a common source of off-by-one or sign errors when converting between them.
- YOLO is the only one of these four formats that is normalized rather than absolute, which makes it convenient for training (since it is resolution-independent) but also means YOLO-format boxes cannot be directly compared, combined, or IoU-computed against boxes from a different image's dimensions without first un-normalizing.
- KITTI's format is unusually rich compared to the other three: it is not purely a 2D bounding-box format at all, but a full per-object annotation line that also encodes occlusion and truncation flags, the observation angle (alpha), and complete 3D dimensions, 3D location, and 3D rotation around the vertical axis (rotation_y), reflecting KITTI's origin as an autonomous-driving dataset where 3D object understanding, not just 2D detection, is the primary goal.

## Worked Examples

**COCO to VOC conversion.** COCO box [100, 200, 50, 80] (x_min=100, y_min=200, width=50, height=80) converts to VOC format as [100, 200, 150, 280], where x_max = 100 + 50 = 150 and y_max = 200 + 80 = 280.

**VOC to YOLO conversion.** VOC box [100, 200, 150, 280] on a 640x480 image converts to YOLO format as [0, 0.195, 0.500, 0.078, 0.167] (assuming class index 0). The computation: box width in pixels = 150 - 100 = 50, box height in pixels = 280 - 200 = 80, box center x in pixels = 100 + 50/2 = 125, box center y in pixels = 200 + 80/2 = 240. Normalizing: x_center/W = 125/640 which is about 0.195; y_center/H = 240/480 = 0.500; w/W = 50/640 which is about 0.078; h/H = 80/480 which is about 0.167.

## Practice Questions

**Q1.** What are the four values in PASCAL VOC's bounding-box format, and how do they differ from COCO's four values for the same geometric box?
> **Answer:** VOC represents a box as [x_min, y_min, x_max, y_max], the top-left and bottom-right corner coordinates in absolute pixels. COCO instead represents the same box as [x_min, y_min, width, height], using the top-left corner plus the box's width and height in absolute pixels. Both are absolute-pixel formats, but the second pair of numbers means something different (a second corner versus a size), which is the main source of conversion errors between them.

**Q2.** Why is it incorrect to compute IoU directly from two raw YOLO-format boxes without any further processing, in the general case?
> **Answer:** YOLO format stores coordinates normalized by each image's own width and height, as fractions in [0, 1], rather than as absolute pixel values. If the two boxes come from images with different pixel dimensions, their normalized coordinates are on different implicit scales and cannot be compared or combined directly. Before computing a meaningful IoU, each YOLO box must be un-normalized, by multiplying its x_center and width by that image's width W, and its y_center and height by that image's height H, to recover actual pixel-space coordinates.

**Q3.** Convert the COCO box [100, 200, 50, 80] into PASCAL VOC format, showing the calculation.
> **Answer:** VOC format is [x_min, y_min, x_max, y_max]. x_min and y_min carry over directly as 100 and 200. x_max = x_min + width = 100 + 50 = 150. y_max = y_min + height = 200 + 80 = 280. The VOC box is [100, 200, 150, 280].

**Q4.** Convert the VOC box [100, 200, 150, 280] into YOLO format for an image of size 640x480, showing each intermediate step.
> **Answer:** Box width in pixels: 150 - 100 = 50. Box height in pixels: 280 - 200 = 80. Box center x in pixels: 100 + 50/2 = 125. Box center y in pixels: 200 + 80/2 = 240. Normalize by image dimensions: x_center/W = 125/640, approximately 0.195. y_center/H = 240/480 = 0.500. w/W = 50/640, approximately 0.078. h/H = 80/480, approximately 0.167. The resulting YOLO-format box (with an illustrative class index of 0) is [0, 0.195, 0.500, 0.078, 0.167].

**Q5.** What makes KITTI's annotation format fundamentally different from VOC, COCO, and YOLO, beyond just using different numbers for the same 2D box?
> **Answer:** KITTI's format is not solely a 2D bounding-box representation. Each annotated object includes 15 attributes covering object type, truncation and occlusion flags, the observation angle (alpha), a conventional 2D bounding box (4 values), full 3D object dimensions (height, width, length), the object's 3D location in the scene, and its rotation around the vertical axis (rotation_y). This reflects KITTI's purpose as an autonomous-driving benchmark, where full 3D scene understanding, not just flat 2D detection, is the actual task being evaluated.
