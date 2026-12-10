function calculateTransferAmounts(amount) {
    if (typeof amount !== "number" && typeof amount !== "string") {
        throw new TypeError("Amount must be a number or a decimal string");
    }

    const decimal = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount));
    if (!decimal) {
        throw new RangeError("Amount must be a decimal with at most two decimal places");
    }

    const amountInCents = Number(decimal[1]) * 100
        + Number((decimal[2] || "").padEnd(2, "0"));
    if (!Number.isSafeInteger(amountInCents)) {
        throw new RangeError("Amount is too large");
    }
    if (amountInCents < 1000 || amountInCents > 100000) {
        throw new RangeError("Amount must be between 10 and 1000 USD");
    }

    // Calculate the 3% fee, with a minimum of 200 cents
    const feeInCents = Math.max(
        200,
        Math.round(amountInCents * 3 / 100)
    );

    return {
        amount: amountInCents / 100,
        fee: feeInCents / 100,
        total: (amountInCents + feeInCents) / 100,
    };
}

function calculateFee(amount) {
    return calculateTransferAmounts(amount).fee;
}

module.exports = { calculateFee, calculateTransferAmounts };
