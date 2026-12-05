'use strict';
const { NoSuchRoom, RoomNotOccupied, ValidationError } = require('../errors');
const { wholeSecond, iso } = require('../time');
const log = require('../log');

const PROPERTY = 'harbour-view';
/** Nobody logs in: a checkout is made by the front desk. */
const FRONT_DESK = 'front-desk';
/** A time rule broken: answered like any malformed body, naming the field.*/
function invalid(field, message) {
  return new ValidationError([{ field, message }]);
}

function makeCheckoutService({ checkouts, rooms, events, clock, inTransaction }) {
  /**
   *   The guest in this room leaves at `at`: the stay is checked out and the room becomes dirty. Refused if the room has
   *   no guest; the times must make sense by the clock: not in the future, not before check-in, an arrival not before
   *   the checkout.
   * The checkout and its event are one transaction.
   */
  async function checkout({ room: no, at, arrivalAt }) {
    if (!(await rooms.room(PROPERTY, no))) throw new NoSuchRoom(no);
    const stay = await rooms.currentStay(PROPERTY, no);
    if (!stay || stay.checkedOutAt !== null) throw new RoomNotOccupied(no);
    const checkedOutAt = wholeSecond(new Date(at));
    if (checkedOutAt > clock.now()) throw invalid('at', 'must not be in the future');
    if (checkedOutAt < stay.checkedInAt) throw invalid('at', 'must not be before the check-in');
    const arrival = arrivalAt ? wholeSecond(new Date(arrivalAt)) : null;
    if (arrival && arrival < checkedOutAt) throw invalid('arrivalAt', 'must not be before the checkout');
    await inTransaction(async (session) => {
    await checkouts.checkOut(stay.stayId, { checkedOutAt, arrivalAt: arrival }, session);
    await events.record({
    propertyId: PROPERTY, roomId: no, stayId: stay.stayId, kind: 'checked_out', at: checkedOutAt, actorId: FRONT_DESK,
    }, session);
    });
    log.event('checked_out', stay.stayId);

    return { stayId: stay.stayId, room: no, checkedOutAt: iso(checkedOutAt), state: 'dirty' };
  }

  return { checkout };
}

module.exports = { makeCheckoutService };