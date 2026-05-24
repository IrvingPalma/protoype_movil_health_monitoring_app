import { RtcTokenBuilder, RtcRole } from 'agora-access-token';

export class AgoraService {
  private appId: string;
  private appCertificate: string;

  constructor() {
    const appId = process.env.AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;

    if (!appId || !appCertificate) {
      throw new Error(
        'AGORA_APP_ID and AGORA_APP_CERTIFICATE environment variables must be set.'
      );
    }

    this.appId = appId;
    this.appCertificate = appCertificate;
  }

  generateToken(
    channelName: string,
    uid: number,
    role: 'publisher' | 'subscriber'
  ): string {
    const agoraRole =
      role === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;

    // Token expires in 3600 seconds (1 hour)
    const expirationTimeInSeconds = 3600;
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

    const token = RtcTokenBuilder.buildTokenWithUid(
      this.appId,
      this.appCertificate,
      channelName,
      uid,
      agoraRole,
      privilegeExpiredTs
    );

    return token;
  }

  generateChannelName(appointmentId: string): string {
    return `channel-${appointmentId}`;
  }
}

export const agoraService = new AgoraService();
