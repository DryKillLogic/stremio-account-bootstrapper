import { getRequest, PROXY_BASE_URL } from '../utils/http';

export const getAddonConfig = async (transportUrl: string): Promise<any> => {
  const response = await getRequest(`${PROXY_BASE_URL}${transportUrl}`);

  if (!response) {
    throw new Error(
      `Error fetching StremThru Store manifest from ${transportUrl}`
    );
  }

  return response;
};
