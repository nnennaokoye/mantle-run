/**
 * MiniPay Integration Utilities
 * Detects MiniPay wallet and provides utilities for MiniPay-specific features
 */

// Minimal ERC20 ABI used for balanceOf
const ERC20_ABI = [
  {
    constant: true,
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    type: "function",
  },
];

// Check if MiniPay wallet is available
export function isMiniPayAvailable(): boolean {
  if (typeof window === 'undefined') return false;

  const hasEthereum = !!(window as any).ethereum;
  const isMiniPay = !!((window as any).ethereum && ((window as any).ethereum as any).isMiniPay);
  
  // Debug logging
  if (hasEthereum) {
    console.log('🔍 Wallet Detection:', {
      hasEthereum,
      isMiniPay,
      walletType: isMiniPay ? 'MiniPay' : 'Other Wallet'
    });
  }
  
  return isMiniPay;
}

// Get connected address from MiniPay
export async function getMiniPayAddress(): Promise<string | null> {
  if (!isMiniPayAvailable()) return null;

  try {
    const accounts = await ((window as any).ethereum as any).request({
      method: "eth_requestAccounts",
      params: [],
    });

    return accounts[0] || null;
  } catch (error) {
    console.error("Error getting MiniPay address:", error);
    return null;
  }
}

// Check MNT balance using viem
export async function checkMNTBalance(
  address: string,
  isTestnet: boolean = false
): Promise<string> {
  try {
    const { createPublicClient, http, formatEther, defineChain } = await import("viem");

    // MNT addresses
    const STABLE_TOKEN_ADDRESS_TESTNET = "0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b"; // Mantle Sepolia
    const STABLE_TOKEN_ADDRESS_MAINNET = "0x765DE816845861e75A25fCA122bb6898B8B1282a"; // Mantle Mainnet

    const Mantle = defineChain({
      id: 5000,
      name: 'Mantle',
      nativeCurrency: { name: 'Mantle', symbol: 'MNT', decimals: 18 },
      rpcUrls: { default: { http: ['https://rpc.mantle.xyz'] } },
    });
    const MantleSepolia = defineChain({
      id: 5003,
      name: 'Mantle Sepolia',
      nativeCurrency: { name: 'Mantle', symbol: 'MNT', decimals: 18 },
      rpcUrls: { default: { http: ['https://rpc.sepolia.mantle.xyz'] } },
    });

    const publicClient = createPublicClient({
      chain: isTestnet ? MantleSepolia : Mantle,
      transport: http((isTestnet ? MantleSepolia : Mantle).rpcUrls.default.http[0]),
    });

    const stableTokenAddress = isTestnet 
      ? STABLE_TOKEN_ADDRESS_TESTNET 
      : STABLE_TOKEN_ADDRESS_MAINNET;

    const balanceInBigNumber = await publicClient.readContract({
      abi: ERC20_ABI,
      address: stableTokenAddress as `0x${string}`,
      functionName: 'balanceOf',
      args: [address as `0x${string}`],
    });

    const balanceInEthers = formatEther(balanceInBigNumber);

    return balanceInEthers;
  } catch (error) {
    console.error("Error checking MNT balance:", error);
    return "0";
  }
}

// Open MiniPay add cash screen
export function openMiniPayAddCash(): void {
  if (typeof window !== 'undefined') {
    window.open('https://minipay.opera.com/add_cash', '_blank');
  }
}

// Check if transaction succeeded
export async function checkTransactionStatus(
  transactionHash: string,
  isTestnet: boolean = false
): Promise<boolean> {
  try {
    const { createPublicClient, http } = await import("viem");
    const { Mantle, MantleSepolia } = await import("viem/chains");

    const publicClient = createPublicClient({
      chain: isTestnet ? MantleSepolia : Mantle,
      transport: http(),
    });

    const receipt = await publicClient.getTransactionReceipt({
      hash: transactionHash as `0x${string}`,
    });

    return receipt.status === "success";
  } catch (error) {
    console.error("Error checking transaction status:", error);
    return false;
  }
}

