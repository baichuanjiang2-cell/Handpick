use napi::bindgen_prelude::*;
use napi_derive::napi;

#[napi(js_name = "rotatePixels", catch_unwind)]
pub fn rotate_pixels(
    data: Uint8ClampedArray,
    width: f64,
    height: f64,
    angle: f64,
) -> Result<Uint8ClampedArray> {
    let normalized = ((angle % 360.0) + 360.0) % 360.0;
    if normalized == 0.0 {
        return Ok(data);
    }
    if normalized != 90.0 && normalized != 180.0 && normalized != 270.0 {
        return Err(Error::from_reason("只支持90度的旋转"));
    }

    let width = dimension(width)?;
    let height = dimension(height)?;
    let len = width
        .checked_mul(height)
        .and_then(|pixels| pixels.checked_mul(4))
        .ok_or_else(|| Error::from_reason("Invalid array length"))?;
    let mut output = vec![0u8; len];
    let source = data.as_ref();
    let exact = source.len() == len;

    match normalized {
        90.0 => {
            for y in 0..height {
                for x in 0..width {
                    let source_index = (y * width + x) * 4;
                    let target_index = (x * height + (height - y - 1)) * 4;
                    copy_pixel(source, &mut output, source_index, target_index, exact);
                }
            }
        }
        180.0 => {
            for y in 0..height {
                for x in 0..width {
                    let source_index = (y * width + x) * 4;
                    let target_index = ((height - y - 1) * width + (width - x - 1)) * 4;
                    copy_pixel(source, &mut output, source_index, target_index, exact);
                }
            }
        }
        270.0 => {
            for y in 0..height {
                for x in 0..width {
                    let source_index = (y * width + x) * 4;
                    let target_index = ((width - x - 1) * height + y) * 4;
                    copy_pixel(source, &mut output, source_index, target_index, exact);
                }
            }
        }
        _ => unreachable!(),
    }

    Ok(Uint8ClampedArray::new(output))
}

fn dimension(value: f64) -> Result<usize> {
    if !value.is_finite() || value < 0.0 {
        return Err(Error::from_reason("Invalid array length"));
    }
    Ok(value.trunc() as usize)
}

fn copy_pixel(
    source: &[u8],
    output: &mut [u8],
    source_index: usize,
    target_index: usize,
    exact: bool,
) {
    if exact {
        output[target_index..target_index + 4]
            .copy_from_slice(&source[source_index..source_index + 4]);
    } else {
        for channel in 0..4 {
            if let Some(slot) = output.get_mut(target_index + channel) {
                *slot = source.get(source_index + channel).copied().unwrap_or(0);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rotates_pixels_clockwise() {
        let input = Uint8ClampedArray::new((0..24).collect());
        let output = rotate_pixels(input, 3.0, 2.0, 90.0).unwrap();
        assert_eq!(
            output.as_ref(),
            &[
                12, 13, 14, 15, 0, 1, 2, 3, 16, 17, 18, 19, 4, 5, 6, 7, 20, 21, 22, 23, 8, 9, 10,
                11,
            ]
        );
    }

    #[test]
    fn rejects_unsupported_angles() {
        let input = Uint8ClampedArray::new(vec![0; 4]);
        assert!(rotate_pixels(input, 1.0, 1.0, 45.0).is_err());
    }
}
