import { PinataSDK } from "pinata-web3";

// Load .env file
const envFile = await Bun.file(".env").text();
for (const line of envFile.split("\n")) {
	const [key, ...valueParts] = line.split("=");
	if (key && valueParts.length) {
		process.env[key.trim()] = valueParts.join("=").trim();
	}
}

const pinata = new PinataSDK({
	pinataJwt: process.env.PINATA_JWT,
	pinataGateway: process.env.GATEWAY_URL,
});

const files = await pinata.listFiles();
// Optional Queries
// .name("Hello")
// .group("GROUP_ID")
// .keyValue("awesome", "true")
// .pageOffset(10)
// .pageLimit(10);

console.log(files);
