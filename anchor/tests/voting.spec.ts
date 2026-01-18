import * as anchor from '@coral-xyz/anchor'
import { Program } from '@coral-xyz/anchor'
import { AddressLookupTableAccount, PublicKey, VOTE_PROGRAM_ID } from '@solana/web3.js'
import { BankrunProvider, startAnchor } from 'anchor-bankrun'
import { Voting } from '../target/types/voting'

const VOTING_PROGRAM_ID = new PublicKey('coUnmi3oBUtwtd9fjeAvSsJssXh5A5xyPbhpewyzRVF')

describe('voting', () => {
  let context
  let provider: BankrunProvider
  let votingProgram: Program<Voting>

  beforeAll(async () => {
    context = await startAnchor('', [{ name: 'voting', programId: VOTING_PROGRAM_ID }], [])
    provider = new BankrunProvider(context)
    votingProgram = new Program<Voting>(
      require('../target/idl/voting.json'),
      provider
    )
  }, 60000)

  it('Initialize Poll', async () => {
    const pollId = 1
    const description = 'What is your favorite type of peanut butter?'
    const pollStart = Math.floor(Date.now() / 1000)
    const pollEnd = pollStart + 86400 // 24 hours later

    const [pollAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(pollId).toArrayLike(Buffer, 'le', 8)],
      VOTING_PROGRAM_ID
    )

    await votingProgram.methods
      .initializePoll(
        new anchor.BN(pollId),
        description,
        new anchor.BN(pollStart),
        new anchor.BN(pollEnd)
      )
      .rpc()

    const poll = await votingProgram.account.poll.fetch(pollAddress)
    console.log(poll);

    expect(poll.pollId.toNumber()).toBe(pollId)
    expect(poll.description).toBe(description)
    expect(poll.pollStart.toNumber()).toBe(pollStart)
    expect(poll.pollEnd.toNumber()).toBe(pollEnd)
    expect(poll.candidateAmount.toNumber()).toBe(0)
  });

  it("initialize candidate", async() => {
    await votingProgram.methods.initializeCandidate(
        "Smooth",
        new anchor.BN(1),
    ).rpc();

    await votingProgram.methods.initializeCandidate(
        "Crunchy",
        new anchor.BN(1),
    ).rpc();

    const [crunchyAddress] = PublicKey.findProgramAddressSync(
        [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Crunchy")],
        VOTING_PROGRAM_ID,
    );

    const crunchyCandidate = await votingProgram.account.candidate.fetch(crunchyAddress);
    console.log(crunchyCandidate);
    expect(crunchyCandidate.candidateVotes.toNumber()).toEqual(0);

    const [smoothAddress] = PublicKey.findProgramAddressSync(
        [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Smooth")],
        VOTING_PROGRAM_ID,
    );

    const smoothCandidate = await votingProgram.account.candidate.fetch(smoothAddress);
    console.log(smoothCandidate);
    expect(smoothCandidate.candidateVotes.toNumber()).toEqual(0);

  });

  it("vote", async() => {
    await votingProgram.methods.vote("Smooth", new anchor.BN(1)).rpc();

    const [smoothAddress] = PublicKey.findProgramAddressSync(
        [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Smooth")],
        VOTING_PROGRAM_ID,
    );
    const smoothCandidate = await votingProgram.account.candidate.fetch(smoothAddress);
    console.log(smoothCandidate);
    expect(smoothCandidate.candidateVotes.toNumber()).toEqual(1);

  });
    
})
