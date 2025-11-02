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

const group = await pinata.groups.create({
	name: "MyFiles",
});

console.log(group);
