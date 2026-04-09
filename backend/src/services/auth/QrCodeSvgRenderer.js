/* Purpose: Render otpauth provisioning URIs as SVG QR codes for authenticator setup. */
import QRCode from 'qrcode';

/**
 * Create a small QR renderer for MFA enrollment payloads.
 */
export function createQrCodeSvgRenderer() {
  return {
    async renderSvg(text) {
      return QRCode.toString(text, {
        margin: 1,
        type: 'svg',
        width: 256
      });
    }
  };
}
